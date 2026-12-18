# TaskFlow Architecture

This document explains how TaskFlow is structured, how a request moves through the system, and why the main implementation decisions were made.

## 1. High-level view

TaskFlow is a two-application monorepo:

- `client/` — a React single-page application built with Vite.
- `server/` — an Express REST API that talks to MongoDB through Mongoose.

```text
Browser
  │
  │  React 19 + React Router + Axios
  │  cookies: taskflow_token (HttpOnly), taskflow_csrf (readable)
  ▼
Vite dev server / production static host
  │
  │  /api/*  (Vite proxy locally; same-origin rewrite recommended in production)
  ▼
Express API (server/app.js)
  │  helmet → cors → express.json → cookie-parser → CSRF check
  │  routes → protect → validators → controllers
  ▼
Mongoose models
  │
  ▼
MongoDB: users, projects, tasks
```

The backend is split into `app.js` and `server.js`:

- `app.js` builds and exports the Express application. Tests import it directly with Supertest, so no port is opened during tests.
- `server.js` loads environment variables, validates required configuration, connects to MongoDB, starts the HTTP listener and handles graceful shutdown.

## 2. Backend layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Entry point | `server/server.js` | Environment checks, database connection, HTTP server, `SIGINT`/`SIGTERM` shutdown |
| App setup | `server/app.js` | Security middleware, CORS, JSON parsing, cookies, CSRF, route mounting, 404 and error handlers |
| Config | `server/config/db.js` | Mongoose connection and disconnection |
| Routes | `server/routes/` | Map HTTP methods and paths to middleware and controllers |
| Middleware | `server/middleware/` | JWT authentication, CSRF, validation result handling, ObjectId checks, rate limiting, central errors |
| Validators | `server/validators/` | express-validator rules for bodies and query strings |
| Controllers | `server/controllers/` | Business logic, ownership checks, database operations, response shaping |
| Models | `server/models/` | Mongoose schemas, enums, validation, indexes, JSON transforms |
| Utilities | `server/utils/` | `ApiError`, `asyncHandler`, cookie options, JWT helpers, pagination/regex/project-stat helpers |
| Tests | `server/tests/` | Vitest + Supertest integration tests against an in-memory MongoDB |

### Why controllers are separate from routes

Routes stay short and readable. Controllers receive already-validated input, perform authorization and persistence, and return one consistent response shape. This makes each file easier to test and explain.

### Async error flow

Express 4 does not catch rejected promises from `async` handlers. Every async controller is wrapped in `asyncHandler`, which forwards rejections to `next(error)`. The central `errorHandler` then maps known errors to safe HTTP responses.

## 3. Request lifecycle

Example: `POST /api/tasks`

1. **Helmet** adds security headers.
2. **CORS** checks the `Origin` header against `CLIENT_URL` (plus localhost origins outside production).
3. **express.json** parses the body with a 1 MB limit.
4. **cookie-parser** populates `req.cookies`.
5. **CSRF middleware** compares the `taskflow_csrf` cookie with the `X-CSRF-Token` header using `crypto.timingSafeEqual`.
6. **Route middleware** runs `protect`, which reads the JWT from the HTTP-only cookie (or `Authorization: Bearer ...`), verifies it, loads the user from MongoDB and attaches `req.user`.
7. **Validators** check title, project id, assignee, priority, status and dates. `handleValidation` converts failures into a `422` response with `{ field, message }` entries.
8. **Controller** verifies that the project exists and belongs to `req.user._id`, rejects assigning the task to another user, and creates the task with `owner: req.user._id`.
9. **Mongoose** validates the schema, including `dueDate >= startDate`, and writes the document.
10. The controller reloads the task with populated `project` and `assignedTo` fields and returns `201` with `{ success: true, message, data }`.
11. On any thrown error, the **error handler** returns a consistent JSON error without leaking stack traces in production.

## 4. Authentication and CSRF

### Login / registration

1. The client calls `GET /api/auth/csrf` if it does not already have a CSRF token.
2. The client sends credentials with the CSRF cookie and matching `X-CSRF-Token` header.
3. The API validates input, hashes the password with bcryptjs (12 rounds) for registration, or compares the password hash for login.
4. The API signs a JWT containing `{ userId }` and sets it in the `taskflow_token` cookie:
   - `httpOnly: true` — JavaScript cannot read it.
   - `sameSite`: `lax` by default, configurable with `COOKIE_SAMESITE` (`none` for cross-site HTTPS).
   - `secure`: true in production or when `SameSite=None`.
   - `maxAge`: derived from `JWT_EXPIRES_IN` (default 7 days).
5. The user object is returned without the password hash.

### CSRF strategy

The API uses a **double-submit cookie**:

- `GET /api/auth/csrf` creates a random 32-byte hex token in the `taskflow_csrf` cookie (not HTTP-only) and returns it in the response body.
- The Axios request interceptor reads that cookie and adds `X-CSRF-Token` to every `POST`, `PUT`, `PATCH` and `DELETE` request.
- The server rejects unsafe requests unless the cookie and header are both present, valid hex tokens and equal.

An attacker on another origin cannot read the CSRF cookie or set a custom header because of the same-origin policy and the CORS allowlist. Safe methods (`GET`, `HEAD`, `OPTIONS`) are exempt.

### Session checks

- `protect` reloads the user from MongoDB on every private request, so a deleted account cannot keep using an old token.
- The Axios response interceptor dispatches `taskflow:unauthorized` on a `401` from a protected endpoint. `AuthContext` then clears the user and `ProtectedRoute` redirects to `/login`.
- Login and registration failures are excluded from that interceptor so a wrong password shows an inline error instead of a redirect.
- Changing the password with an incorrect current password returns `400`, not `401`, because the session is still valid. This avoids an unwanted logout.

## 5. Authorization and ownership

TaskFlow is a single-owner workspace. Authorization is enforced in database queries, not only in the UI:

- Project list/count: `{ owner: req.user._id, ...filters }`.
- Project read/update/delete: `{ _id: req.params.id, owner: req.user._id }`.
- Task list aggregation: `$match` starts with `owner: ObjectId(req.user._id)`.
- Task read/update/delete: `{ _id: req.params.id, owner: req.user._id }`.
- Creating or moving a task checks that the target project belongs to the user.
- Assigning a task to anyone other than the owner is rejected with `400`.

A user requesting another user's record receives `404`, which avoids revealing whether the record exists.

## 6. Querying, filtering and pagination

### Projects

`GET /api/projects` builds a filter from `search`, `status` and `owner`, applies a sort map, then runs `find().skip().limit().lean()` and `countDocuments()` in parallel. Task counts and progress are added with one grouped aggregation in `addProjectStats`, avoiding N+1 queries.

### Tasks

`GET /api/tasks` uses an aggregation pipeline:

1. `$match` with owner, search, status, priority, project and deadline filters.
2. `$addFields` computes `priorityWeight` so priority sorts logically (Critical → High → Medium → Low).
3. `$sort` applies the selected sort.
4. `$facet` returns paged `items` and a `meta` count in one round trip.
5. Lookups populate the project (`name`, `status`) and assignee (`name`, `email`) without exposing password fields.

Search input is escaped with `escapeRegex` before being placed in `$regex`, so characters such as `.*` are treated as literal text.

Deadline filters:

| Value | Meaning |
| --- | --- |
| `overdue` | `dueDate < now`; excludes `Completed` unless a status filter was explicitly set |
| `today` | Due between local start of today and start of tomorrow |
| `week` | Due from now through the next 7 days |
| `upcoming` | Due from now onward |

Pagination is capped at 50 items per page. Invalid query values return `422`; invalid ids return `400`.

## 7. Dashboard calculations

`GET /api/dashboard/stats` loads the user's projects and tasks and calculates:

- `totalProjects`, `activeProjects` (`In Progress`), `totalTasks`.
- Counts by status and priority.
- `completedTasks`, `inProgressTasks`, `pendingTasks` (`To Do` + `Review`), `overdueTasks`.
- `completionRate = round(completed / total * 100)`.
- Per-project task count, completed count, progress percentage and overdue flag.
- Seven days of `weeklyProductivity`: tasks created and tasks completed per day. `completedAt` is used for completions.

`GET /api/dashboard/activity` returns:

- `recentTasks` — latest updated tasks.
- `recentlyCompleted` — completed tasks ordered by `completedAt`.
- `upcomingDeadlines` — pending tasks due from now onward, ordered by due date.
- `overdueDeadlines` — pending tasks already past due.
- `recentProjects` — recently updated projects with task statistics.

The frontend renders these values directly. No dashboard number is hardcoded.

## 8. Project deletion strategy

Deleting a project must also delete its tasks.

**Preferred path (MongoDB Atlas / replica set):**

```js
await session.withTransaction(async () => {
  await Task.deleteMany({ project: projectId, owner: ownerId }).session(session);
  await Project.findOneAndDelete({ _id: projectId, owner: ownerId }).session(session);
});
```

Both deletes commit together or roll back together.

**Fallback (standalone MongoDB):**

A standalone server rejects transactions with error code 20 or 263. The controller detects that case and:

1. Deletes the project's tasks.
2. Deletes the project.

This order prevents orphaned tasks if the second operation fails. The trade-off is that the fallback is not atomic: if the project delete fails after the task delete, the project remains with no tasks. The API response includes `usedTransaction: true|false` so the behaviour is observable. This is documented as a known limitation.

## 9. Frontend architecture

```text
src/
├── main.jsx                 React root, Inter font, global CSS
├── App.jsx                  BrowserRouter, providers, route table
├── context/
│   ├── AuthContext.jsx      user, initializing, login, register, logout, updateProfile
│   ├── ToastContext.jsx     toast provider and viewport
│   └── toastContext.js      context object (keeps Fast Refresh clean)
├── hooks/
│   ├── useAuth.js
│   ├── useToast.js
│   └── useDebouncedValue.js
├── layouts/DashboardLayout.jsx
├── components/              reusable UI (cards, modals, sidebar, states, skeletons)
├── pages/                   Login, Register, Dashboard, Projects, ProjectDetails, Tasks, Profile, NotFound
├── services/                Axios instance and endpoint wrappers
├── utils/                   date formatting, badge class mapping
└── styles/global.css        design tokens, components, responsive rules
```

### State management

- **Server data** is fetched per page with `useState` + `useEffect` and stored in page-local state. No global data cache is used; this keeps the app small and easy to follow.
- **Auth state** is global through `AuthContext`. On first load it calls `GET /api/auth/me`; the HTTP-only cookie makes the session persist across refreshes.
- **Toasts** are global through `ToastContext`.
- **Filters and pagination** are local state and are sent to the API as query parameters. Search inputs are debounced by 350 ms.
- **Stale responses** are ignored with a request counter in Projects and Tasks, so a slow earlier request cannot overwrite a newer filter result.

### Routing

| Route | Access | Page |
| --- | --- | --- |
| `/login`, `/register` | Public only | Redirect to `/dashboard` when already logged in |
| `/dashboard` | Protected | Dashboard |
| `/projects` | Protected | Projects list |
| `/projects/:id` | Protected | Project details |
| `/tasks` | Protected | Tasks list |
| `/profile` | Protected | Profile and password |
| `/` | Protected | Redirect to `/dashboard` |
| `*` | Public | 404 page |

`ProtectedRoute` shows a loading state while the session is checked, then redirects unauthenticated users to `/login` and stores the intended location. After login, the user returns to that location.

### API layer

`services/api.js` creates one Axios instance:

- `baseURL`: `VITE_API_URL` or `/api`.
- `withCredentials: true`.
- Request interceptor: ensures a CSRF token exists and adds `X-CSRF-Token` for unsafe methods.
- Response interceptor: emits `taskflow:unauthorized` on protected `401` responses.
- `getErrorMessage(error)` converts Axios/API errors into one readable sentence, including field validation errors.

### Styling

`styles/global.css` contains a small design system:

- CSS variables for colours, shadows, radii and typography.
- Reusable classes for buttons, cards, badges, forms, modals, tables/lists, skeletons and toasts.
- Breakpoints at 1280, 1120, 980, 960, 760, 640 and 440 px.
- A fixed sidebar on desktop that becomes an off-canvas drawer with an overlay below 980 px.
- `prefers-reduced-motion` support.

## 10. Development proxy and production topology

### Local development

Vite serves the React app on port 5173 and proxies `/api` to `http://localhost:5000`. The proxy removes the `Origin` header because it is a server-to-server call. This keeps cookies first-party and avoids CORS issues when the app is shown through a preview domain.

### Production (deployed)

The live application runs as one Vercel project with a MongoDB Atlas database:

- Vercel serves the built React files and routes `/api/*` to `api/index.js`, an Express serverless function that imports `server/app.js`.
- The function connects Mongoose lazily to Atlas using `MONGO_URI` (or `MONGODB_URI`), reuses the connection while the instance is warm, and returns a `503` JSON response if the database is unavailable.
- Browser and API share the same origin, so the auth and CSRF cookies are first-party. `SameSite=Lax` works and third-party cookie blocking is avoided.
- `server/app.js` allowlists the deployment's own `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` origins, in addition to any comma-separated origins in `CLIENT_URL`.
- In production, `trust proxy` is enabled and cookies are `Secure`.

### Alternative: separate frontend and API origins

If the frontend and API are deployed on different sites, for example Vercel for the client and Render for the API:

- Set `VITE_API_URL=https://<api-host>/api` on the frontend.
- Set `COOKIE_SAMESITE=none`, `NODE_ENV=production` and `CLIENT_URL=https://<frontend-host>` on the API.
- The CSRF helper still works: when the CSRF cookie belongs to the API domain and is not visible to `document.cookie` on the frontend domain, `ensureCsrfToken()` falls back to `GET /api/auth/csrf`, which returns the token in the response body.
- Some browsers block third-party cookies, so the single-origin deployment is more reliable.

## 11. Trade-offs and extension points

| Decision | Benefit | Trade-off / extension |
| --- | --- | --- |
| Page-local server state | Simple, explicit, no extra dependency | Add TanStack Query if caching/refetching grows |
| Stateless JWT | No session store required | No server-side revocation; add token versioning or refresh tokens |
| Single-owner model | Clear authorization rules | Add project members/roles for team collaboration |
| In-memory rate limiter | Zero infrastructure | Use a shared Redis store for multiple instances |
| Regex search | Simple substring matching | Use Atlas Search for large datasets |
| Aggregation task list | Logical priority sort and one-query pagination | More complex than a simple `find()`; keep pipeline documented |
| Hand-written CSS | No UI framework lock-in, small bundle | Design consistency depends on shared classes and variables |
