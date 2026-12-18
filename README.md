# TaskFlow — Smart Project & Task Management System

TaskFlow is a full-stack MERN application that helps a user plan projects, organise tasks, track deadlines and understand progress through a real-time dashboard. It was built as a technical assessment for the **Software Developer Intern** role at **Frigga Cloud**.

> **Status:** The application is complete, tested, and deployed at **[taskflow-mern-project-management.vercel.app](https://taskflow-mern-project-management.vercel.app)** (Vercel + MongoDB Atlas). The public repository is **[RohitKhobare/TaskFlow_mern_project_management](https://github.com/RohitKhobare/TaskFlow_mern_project_management)**. The **Code0 activities remain an honest template** because Code0 was not used in this build environment; complete them with real Code0 sessions in VS Code before submitting; see [AI development experience](#19-ai-development-experience).

---

## Table of contents

1. [Project overview](#1-project-overview)
2. [Problem statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Features and functionality](#4-features-and-functionality)
5. [Screenshots](#5-screenshots)
6. [Technology stack](#6-technology-stack)
7. [Application architecture](#7-application-architecture)
8. [Folder structure](#8-folder-structure)
9. [Database design](#9-database-design)
10. [REST API documentation](#10-rest-api-documentation)
11. [Security and validation](#11-security-and-validation)
12. [Prerequisites](#12-prerequisites)
13. [Installation and environment configuration](#13-installation-and-environment-configuration)
14. [Running the application](#14-running-the-application)
15. [Testing](#15-testing)
16. [Deployment guide](#16-deployment-guide)
17. [Known limitations](#17-known-limitations)
18. [Future enhancements](#18-future-enhancements)
19. [AI development experience](#19-ai-development-experience)
20. [Code0 usage documentation](#20-code0-usage-documentation)
21. [Submission checklist](#21-submission-checklist)
22. [Technical notes for the interview](#22-technical-notes-for-the-interview)

---

## 1. Project overview

**Project name:** TaskFlow  
**Project type:** Full-stack web application (MERN)  
**Repository name:** `TaskFlow_mern_project_management`

TaskFlow is a clean, single-owner project management workspace. A user registers, logs in and gets a private workspace where every project, task and dashboard number belongs to their account. The interface is a responsive SaaS-style dashboard with a light theme, sidebar navigation, charts, filters, modals, loading skeletons, empty states and toast notifications.

The project was developed to demonstrate:

- Full-stack MERN integration with a clear frontend/backend boundary.
- Modular, maintainable code with separation of concerns.
- Secure authentication and server-side authorization.
- Real database-backed features, not hardcoded UI data.
- Automated API tests plus manual browser verification.
- Honest, verifiable use of AI development tools.

---

## 2. Problem statement

Small teams and independent developers often spread work across notes, spreadsheets and chat messages. This makes it hard to answer simple questions:

- Which projects are active, and which are overdue?
- What should I work on next?
- How much work is completed, in progress or still waiting?
- Which tasks are due soon, and which ones have already slipped?

TaskFlow solves this by putting projects, tasks, priorities, deadlines and progress into one focused workspace. The dashboard turns the stored data into useful statistics instead of showing sample numbers.

---

## 3. Objectives

1. Build a complete MERN application with React, Express, Node.js and MongoDB.
2. Implement JWT authentication with secure HTTP-only cookies and CSRF protection.
3. Provide complete project and task CRUD with server-side validation and ownership checks.
4. Calculate dashboard statistics and charts from the authenticated user's real data.
5. Support search, filtering, sorting and pagination through backend API queries.
6. Write automated API tests for the main workflows and error cases.
7. Deliver a responsive, accessible and visually professional interface.
8. Document the architecture, API, database, testing and AI-assisted development clearly.

---

## 4. Features and functionality

### Authentication and account

- Register with name, email, password and password confirmation.
- Login and logout.
- Passwords hashed with bcryptjs (cost factor 12); plaintext passwords are never stored or returned.
- JWT stored in an **HTTP-only cookie** (`taskflow_token`), with CSRF protection using a double-submit cookie.
- Persistent session across browser refreshes.
- Protected frontend routes and protected API routes.
- Profile page: view and update name/email, change password, log out.
- Duplicate email detection and friendly validation messages.
- Rate limiting on authentication and password endpoints.

### Dashboard

- Real statistics from MongoDB: total projects, total tasks, in-progress tasks, completed tasks, pending tasks and overdue tasks.
- Completion rate and tasks added this week.
- Charts built with Recharts:
  - Weekly productivity (tasks created and completed over the last seven days).
  - Task status distribution (donut chart).
  - Priority mix (horizontal bar chart).
- Project progress list with task completion percentage.
- Recently updated projects tab.
- Upcoming deadlines list.
- Task activity tabs: recently updated tasks and recently completed tasks.
- Purpose-built loading skeletons and empty states.

### Projects

- Create, view, edit and delete projects.
- Project statuses: **Planning**, **In Progress**, **Completed**, **On Hold**.
- Project start date and deadline, with date-range validation.
- Calculated task counts and progress percentage.
- Project details page with hero summary, progress bar, deadline information and its tasks.
- Search by name, filter by status, sort by newest/oldest/name/deadline.
- Pagination on the projects list.
- Delete confirmation that warns how many tasks will also be deleted.
- Deleting a project removes its tasks. MongoDB Atlas uses a transaction; a documented fallback handles standalone MongoDB instances.

### Tasks

- Create, edit and delete tasks.
- Task fields: title, description, project, assignee, priority, status, start date, due date and completion timestamp.
- Task statuses: **To Do**, **In Progress**, **Review**, **Completed**.
- Task priorities: **Low**, **Medium**, **High**, **Critical**.
- Quick status change directly from the task card.
- `completedAt` is set automatically when a task becomes **Completed**, cleared when it is reopened, and used for weekly productivity.
- Search by title; filter by status, priority, project and deadline (overdue, today, this week, upcoming).
- Sort by newest, oldest, due date, priority (logical order Critical → High → Medium → Low) and title.
- Pagination on the tasks list.
- Delete confirmation.

### User experience

- Responsive desktop, tablet and mobile layouts.
- Mobile navigation drawer with overlay.
- Reusable modal dialogs, confirmation dialogs, toast notifications, loading skeletons, empty states and error states with retry.
- Accessible form labels, semantic buttons, `aria-invalid`, progressbar roles, dialog roles and visible focus styles.
- No non-functional buttons: every visible action is connected to a real workflow.

---

## 5. Screenshots

All screenshots below were captured from the running application, backed by the real Express API and a local MongoDB-compatible database. Demo data was created through the UI; no dashboard numbers are hardcoded. They are illustrative of the local test workspace, not a hosted production deployment.

### Login

![TaskFlow login page](screenshots/login.png)

### Registration

![TaskFlow registration page](screenshots/register.png)

### Dashboard

![TaskFlow dashboard with statistics and charts](screenshots/dashboard.png)

### Projects

![TaskFlow projects list](screenshots/projects.png)

### Project details

![TaskFlow project details page](screenshots/project-details.png)

### Tasks

![TaskFlow tasks list with filters](screenshots/tasks.png)

### Profile

![TaskFlow profile and password settings](screenshots/profile.png)

### Mobile views

| Dashboard | Navigation drawer | Tasks |
| --- | --- | --- |
| ![Mobile dashboard](screenshots/mobile-dashboard.png) | ![Mobile navigation drawer](screenshots/mobile-menu.png) | ![Mobile tasks](screenshots/mobile-tasks.png) |

---

## 6. Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React 19 + Vite 6 | Component-based UI and fast development/build tooling |
| Routing | React Router DOM 6 | Client-side routes and protected layouts |
| HTTP client | Axios | API requests, credentials and CSRF header injection |
| Icons | Lucide React | Consistent icon set |
| Charts | Recharts | Dashboard visualisations |
| Styling | Hand-written CSS3 | Responsive design system with CSS variables |
| Font | Inter Variable (`@fontsource-variable/inter`) | Bundled, offline-safe typography |
| Backend | Node.js + Express 4 | REST API and server runtime |
| Database | MongoDB + Mongoose 8 | Document storage, schemas, indexes and validation |
| Authentication | JSON Web Tokens + bcryptjs | Cookie-based sessions and password hashing |
| Security | Helmet, CORS, cookie-parser, express-rate-limit, CSRF middleware | Headers, origin allowlist, rate limiting and CSRF protection |
| Validation | express-validator | Request body and query validation |
| Testing | Vitest + Supertest + mongodb-memory-server | Isolated API integration tests |
| Linting | ESLint 9 | Frontend static checks |
| Tooling | Git, npm, VS Code, Postman-compatible API | Development workflow |
| AI assistance | Freebuff coding agent | Code generation and verification (see [AI section](#19-ai-development-experience)) |

The project intentionally uses **JavaScript**, not TypeScript, to keep the implementation straightforward to explain in an interview.

---

## 7. Application architecture

TaskFlow uses a modular MVC-style backend and a component-based React frontend.

```text
┌──────────────────────────────┐
│        React client          │
│  Pages → Components/Hooks    │
│  AuthContext  ToastContext   │
│  Services (Axios)            │
└──────────────┬───────────────┘
               │ HTTPS /api/*  (cookies + X-CSRF-Token)
               ▼
┌──────────────────────────────┐
│      Express REST API        │
│  app.js                      │
│  → Helmet, CORS, JSON parser │
│  → cookie-parser             │
│  → CSRF middleware           │
│  → Routes                    │
│  → protect (JWT) middleware  │
│  → validators + handleValid. │
│  → Controllers               │
│  → Central error handler     │
└──────────────┬───────────────┘
               │ Mongoose models and queries
               ▼
┌──────────────────────────────┐
│          MongoDB             │
│  users · projects · tasks    │
└──────────────────────────────┘
```

### Request lifecycle

1. React calls a service function such as `taskService.create(payload)`.
2. Axios sends the request with `withCredentials: true`. For unsafe methods it reads the CSRF cookie and adds `X-CSRF-Token`.
3. Express runs security middleware, CSRF verification and route-level JWT authentication.
4. express-validator checks and sanitises input; failures return `422` with field errors.
5. The controller checks record ownership, applies business rules and uses Mongoose to read/write MongoDB.
6. A consistent JSON response returns to React. Errors are converted to safe HTTP responses by the central error middleware.
7. React updates state, shows a toast, or displays an inline error; list/dashboard data is reloaded from the API.

### Key design decisions

- **Cookies instead of localStorage for auth.** The JWT lives in an HTTP-only cookie, so JavaScript cannot read it. A separate non-HTTP-only CSRF cookie plus matching header protects state-changing requests.
- **Authorization is enforced in MongoDB queries.** Project/task queries include `owner: req.user._id`, and updates/deletes use both the record id and owner. Hiding UI buttons is never the only protection.
- **Validation at the boundary.** Validators live in `server/validators`, separate from controllers. Mongoose schemas add a second layer, including date-range checks.
- **Consistent response contract.** Success responses use `{ success: true, data, ... }`; failures use `{ success: false, message, errors? }`.
- **Pagination and filtering stay server-side.** The client sends query parameters; the API builds the MongoDB filters, sort, skip and limit. Regex input is escaped to prevent regex injection and expensive patterns.
- **Aggregation for task lists.** Task listing uses a MongoDB aggregation pipeline so priority sorts in logical order and project/assignee data is populated in one query.
- **Dashboard computed from real data.** Dashboard endpoints read the user's projects and tasks and calculate every value, including weekly productivity from `completedAt`.
- **Two delete modes.** Deleting a project uses a transaction when the MongoDB deployment supports it (Atlas replica sets do). On a standalone server, the controller deletes the project's tasks first, then the project, preventing orphaned tasks. This fallback is explicitly documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## 8. Folder structure

```text
taskflow/
├── api/
│   └── index.js                 # Vercel serverless entry for the Express API
├── package.json                 # Root scripts and API dependencies for Vercel
├── package-lock.json
├── vercel.json                  # Vercel build, routing and function settings
├── client/
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       │   ├── AuthShell.jsx
│       │   ├── ConfirmDialog.jsx
│       │   ├── EmptyState.jsx
│       │   ├── ErrorState.jsx
│       │   ├── LoadingSpinner.jsx
│       │   ├── Logo.jsx
│       │   ├── Modal.jsx
│       │   ├── Navbar.jsx
│       │   ├── Pagination.jsx
│       │   ├── ProjectCard.jsx
│       │   ├── ProjectModal.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── Sidebar.jsx
│       │   ├── Skeleton.jsx
│       │   ├── StatCard.jsx
│       │   ├── TaskCard.jsx
│       │   └── TaskModal.jsx
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   ├── ToastContext.jsx
│       │   └── toastContext.js
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useDebouncedValue.js
│       │   └── useToast.js
│       ├── layouts/DashboardLayout.jsx
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   ├── Login.jsx
│       │   ├── NotFound.jsx
│       │   ├── Profile.jsx
│       │   ├── ProjectDetails.jsx
│       │   ├── Projects.jsx
│       │   ├── Register.jsx
│       │   └── Tasks.jsx
│       ├── services/
│       │   ├── api.js
│       │   ├── authService.js
│       │   ├── dashboardService.js
│       │   ├── projectService.js
│       │   └── taskService.js
│       ├── styles/global.css
│       ├── utils/
│       │   ├── badges.js
│       │   └── formatDate.js
│       ├── App.jsx
│       └── main.jsx
├── server/
│   ├── .env.example
│   ├── app.js
│   ├── server.js
│   ├── vitest.config.js
│   ├── package.json
│   ├── package-lock.json
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── dashboardController.js
│   │   ├── projectController.js
│   │   └── taskController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── csrfMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimiters.js
│   │   └── validationMiddleware.js
│   ├── models/
│   │   ├── Project.js
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── projectRoutes.js
│   │   └── taskRoutes.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   ├── cookies.js
│   │   ├── generateToken.js
│   │   └── queryHelpers.js
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── projectValidator.js
│   │   └── taskValidator.js
│   └── tests/
│       ├── setup.js
│       ├── helpers.js
│       ├── auth.test.js
│       ├── projects.test.js
│       ├── tasks.test.js
│       └── dashboard.test.js
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   ├── DEPLOYMENT.md
│   ├── TESTING.md
│   └── AI_DEVELOPMENT_LOG.md
├── screenshots/
├── .gitignore
└── README.md
```

---

## 9. Database design

TaskFlow uses three MongoDB collections through Mongoose.

### `users`

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–60 characters |
| `email` | String | Required, unique, lowercase, valid email format |
| `password` | String | Required, bcrypt hash, `select: false` |
| `createdAt`, `updatedAt` | Date | Automatic timestamps |

### `projects`

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–100 characters |
| `description` | String | Optional, max 2000 characters |
| `owner` | ObjectId → `User` | Required, indexed |
| `status` | String | `Planning`, `In Progress`, `Completed`, `On Hold` |
| `startDate` | Date | Defaults to now |
| `dueDate` | Date | Required and must be on/after `startDate` |
| `createdAt`, `updatedAt` | Date | Automatic timestamps |

### `tasks`

| Field | Type | Notes |
| --- | --- | --- |
| `title` | String | Required, 2–150 characters |
| `description` | String | Optional, max 2000 characters |
| `project` | ObjectId → `Project` | Required, indexed |
| `owner` | ObjectId → `User` | Required, indexed |
| `assignedTo` | ObjectId → `User` or `null` | Optional; single-owner workspace |
| `priority` | String | `Low`, `Medium`, `High`, `Critical` |
| `status` | String | `To Do`, `In Progress`, `Review`, `Completed` |
| `startDate` | Date | Defaults to now |
| `dueDate` | Date | Required and must be on/after `startDate` |
| `completedAt` | Date or `null` | Set when status becomes `Completed`; cleared when reopened |
| `createdAt`, `updatedAt` | Date | Automatic timestamps |

**Relationships:** a user owns many projects and tasks; a project owns many tasks; a task belongs to one project and one owner. Ownership is enforced in every private query. Password hashes are excluded from queries and stripped from JSON.

More detail, including indexes and deletion strategy: [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)

---

## 10. REST API documentation

Base URL locally: `http://localhost:5000/api`  
Content type: `application/json`  
Authentication: `taskflow_token` HTTP-only cookie (or `Authorization: Bearer <token>` for API clients such as Postman).  
CSRF: unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) require the `taskflow_csrf` cookie and a matching `X-CSRF-Token` header. Get the token from `GET /api/auth/csrf`.

### Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/auth/csrf` | Public | Issue/return CSRF token cookie |
| `POST` | `/api/auth/register` | Public + CSRF | Create account and start session |
| `POST` | `/api/auth/login` | Public + CSRF | Authenticate and start session |
| `POST` | `/api/auth/logout` | Public + CSRF | Clear auth cookie |
| `GET` | `/api/auth/me` | Private | Get current user |
| `PUT` | `/api/auth/profile` | Private + CSRF | Update name and/or email |
| `PUT` | `/api/auth/change-password` | Private + CSRF | Change password (requires current password) |

### Projects

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/projects` | Private + CSRF | Create project |
| `GET` | `/api/projects` | Private | List own projects |
| `GET` | `/api/projects/:id` | Private | Get one owned project with stats |
| `PUT` | `/api/projects/:id` | Private + CSRF | Update owned project |
| `DELETE` | `/api/projects/:id` | Private + CSRF | Delete owned project and its tasks |

Project query parameters: `search`, `status`, `sort` (`newest`, `oldest`, `name_asc`, `deadline`), `page`, `limit` (max 50).

### Tasks

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/tasks` | Private + CSRF | Create task |
| `GET` | `/api/tasks` | Private | List own tasks |
| `GET` | `/api/tasks/:id` | Private | Get one owned task |
| `PUT` | `/api/tasks/:id` | Private + CSRF | Update owned task |
| `DELETE` | `/api/tasks/:id` | Private + CSRF | Delete owned task |

Task query parameters: `search`, `status`, `priority`, `project`, `deadline` (`overdue`, `today`, `week`, `upcoming`), `sort` (`newest`, `oldest`, `due_date_asc`, `due_date_desc`, `priority`, `title`), `page`, `limit` (max 50).

### Dashboard

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Private | Overview, status/priority totals, project progress, weekly productivity |
| `GET` | `/api/dashboard/activity` | Private | Recent tasks, recently completed, upcoming/overdue deadlines, recent projects |

### Health

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server and database connection status |

### Response contract

```json
{
  "success": true,
  "data": {},
  "pagination": {
    "page": 1,
    "limit": 9,
    "total": 4,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```

```json
{
  "success": false,
  "message": "Validation failed. Please check the highlighted fields.",
  "errors": [{ "field": "email", "message": "Please provide a valid email address." }]
}
```

Common status codes: `200` success, `201` created, `400` invalid id/request/current password, `401` unauthenticated or invalid login, `403` CSRF/CORS failure, `404` missing or not-owned resource, `409` duplicate email, `422` validation error, `429` rate limit, `500` unexpected server error.

Full request/response examples: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)

---

## 11. Security and validation

- **Password hashing:** bcryptjs with 12 salt rounds. The `password` field uses `select: false` and is removed by the User JSON transform.
- **JWT cookie:** HTTP-only, `SameSite` configurable (`lax` default, `none` for cross-site HTTPS), `Secure` in production.
- **CSRF:** double-submit cookie. The `taskflow_csrf` cookie is readable by the client and must match the `X-CSRF-Token` header on every state-changing `/api` request. Tokens are compared with `crypto.timingSafeEqual`.
- **Authorization:** every project/task query is scoped to `req.user._id`. Another user receives `404`, which avoids leaking whether a record exists.
- **Input validation:** express-validator rules plus Mongoose schema validation; malformed MongoDB ids return `400`; unknown bodies are ignored, not spread into models.
- **NoSQL injection and regex safety:** controllers read named fields and cast ids; search strings are escaped before being used in `$regex`.
- **Rate limiting:** 30 requests per 15 minutes per IP on login, registration and password change (disabled in the automated test environment).
- **Headers and CORS:** Helmet security headers; CORS allowlist from `CLIENT_URL`; credentials enabled; production mode allows only configured origins.
- **Error handling:** central error middleware hides stack traces in production; unexpected errors are logged server-side.
- **Graceful shutdown:** `server.js` closes the HTTP server and MongoDB connection on `SIGINT`/`SIGTERM`.

---

## 12. Prerequisites

- **Node.js 18.18 or newer** (tested on Node 24.22.1)
- **npm 9 or newer**
- A **MongoDB Atlas** account and free cluster (or a local MongoDB server for development)
- Git
- VS Code (required for the Code0 follow-up activities)
- Code0 VS Code extension (required by the assessment; see [AI development experience](#19-ai-development-experience))

---

## 13. Installation and environment configuration

### 13.1 Clone and install

```bash
git clone https://github.com/RohitKhobare/TaskFlow_mern_project_management.git
cd TaskFlow_mern_project_management

# Backend
cd server
npm install

# Frontend (new terminal or after returning to the root)
cd ../client
npm install
```

### 13.2 Create a MongoDB Atlas cluster

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a free cluster.
2. Create a database user with read/write access.
3. Under **Network Access**, allow your development IP (and your backend host's IP when deployed).
4. Choose **Connect → Drivers → Node.js** and copy the connection string.
5. Replace the password and add a database name, for example `taskflow`.

### 13.3 Backend environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```dotenv
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/taskflow?retryWrites=true&w=majority&appName=TaskFlow
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_SAMESITE=lax
```

Generate a strong JWT secret, for example:

```bash
openssl rand -base64 48
```

Never commit `server/.env`. It is ignored by `.gitignore`.

### 13.4 Frontend environment

The Vite dev server proxies `/api` to `http://localhost:5000` by default, which keeps cookies first-party and needs no frontend `.env` file locally.

If you prefer a direct cross-origin API URL, create `client/.env` from `client/.env.example`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Both approaches work locally because the backend allows localhost origins in development. The proxy approach is recommended.

---

## 14. Running the application

### Start the backend

```bash
cd server
npm run dev      # nodemon, auto-restarts on changes
# or
npm start        # plain Node.js
```

Expected output:

```text
MongoDB connected: <cluster-host>/taskflow
TaskFlow API running on http://localhost:5000 (development)
```

Check health: `GET http://localhost:5000/api/health`

### Start the frontend

```bash
cd client
npm run dev
```

Open the printed URL, usually `http://localhost:5173`.

### First workflow

1. Open `/register`, create an account and you land on the dashboard.
2. Create a project from **Projects → New project**.
3. Create tasks from **Tasks → New task** (or from a project's details page).
4. Change a task status from its card; refresh the browser to confirm persistence.
5. Open **Dashboard** to see statistics and charts calculated from your data.

### Production build locally

```bash
cd client
npm run build
npm run preview
```

---

## 15. Testing

### Automated backend tests

The backend uses Vitest, Supertest and `mongodb-memory-server`, so tests run against an isolated in-memory MongoDB and never touch your Atlas data.

```bash
cd server
npm test
```

**Actual result from the final run on 18 December 2026:**

```text
Test Files  4 passed (4)
Tests       39 passed (39)
```

Coverage includes:

- Registration, duplicate email, invalid input, login success/failure, logout, protected routes, invalid tokens, profile updates and password change.
- CSRF rejection when the token is missing.
- Project CRUD, validation, date ranges, search/filter/sort/pagination, regex-literal search, ownership isolation, cascade task deletion and progress counts.
- Task CRUD, validation, owned-project/assignee rules, all task filters, deadline filters, priority sort, pagination, `completedAt` state transitions and ownership isolation.
- Dashboard zero state, real calculated statistics, activity lists, user isolation and live updates after create/delete.

### Frontend checks

```bash
cd client
npm run lint
npm run build
```

**Actual final results:**

- `npm run lint` — exit code `0`, no warnings or errors.
- `npm run build` — exit code `0`, Vite build succeeded; large libraries are split into separate chunks.

### Browser workflow checks (manual, with Playwright in the build environment)

The running application was exercised through the real UI and API:

- Registered a new account and saw the empty dashboard with zeroed real statistics.
- Created four projects and thirteen tasks through the modal forms; verified counts, progress percentages and dashboard totals.
- Search for `onboarding` returned one task; status filter `In Progress` returned three; deadline filter `overdue` returned two; priority sort placed `Critical` first.
- Quick task status change persisted and refreshed the list; deleting a task returned the count to thirteen.
- Project details: edited and restored the project name, added a task from the project page (project preselected), deleted that task and saw the list/count update.
- Profile: invalid email showed a field error; name-only update updated the sidebar; wrong current password showed an inline error and kept the session; mismatched passwords showed a field error; valid password change succeeded.
- Logout, protected-route redirect, wrong-password login rejection, login with the new password, and session survival after reload all worked.
- Mobile at 390×844: dashboard, tasks and project details had no horizontal overflow; the navigation drawer opened, navigated and closed correctly.

### Bugs found and fixed during testing

| Bug | Root cause | Fix | Verification |
| --- | --- | --- | --- |
| Task creation returned `500` | Mongoose populate projection mixed inclusion and `-__v` exclusion | Removed `-__v` from populate strings | All task tests passed |
| Profile name-only update showed “already up to date” | Frontend checked whether `payload.email` existed instead of whether anything changed | Compare name and email with the current user, then send the right payload | Browser test updated the name and sidebar |
| Wrong current password logged the user out | API returned `401`; the Axios interceptor treats any non-login `401` as an expired session | API now returns `400` for an incorrect current password and the session stays active | API test and browser test confirmed |

More detail: [docs/TESTING.md](docs/TESTING.md)

### Live deployment verification (18 December 2026)

The production site was checked against the real Vercel deployment and the MongoDB Atlas cluster:

- `GET /api/health` returned `200` with `"database": "connected"`.
- 20 live API checks passed: CSRF rejection, registration, HTTP-only session cookie, CORS allowlist, project creation, task creation, dashboard totals, search/filter/sort, quick status update, cascade delete, logout and protected-route rejection.
- Browser check on the live URL: login, dashboard load, project creation and persistence after reload all worked.
- The test account and its project were removed after verification.

---

## 16. Deployment guide

**Live deployment:** [https://taskflow-mern-project-management.vercel.app](https://taskflow-mern-project-management.vercel.app)

The application runs as **one Vercel project** (React static build plus the Express API as a serverless function) with a free **MongoDB Atlas** cluster. The browser uses one origin, so the auth and CSRF cookies stay first-party (`SameSite=Lax`, `Secure`).

### Deployment layout

| Part | Setting |
| --- | --- |
| Vercel project | `taskflow-mern-project-management` (Hobby plan, function region `bom1`) |
| Build | `vercel.json` installs root, server and client dependencies, builds `client`, and publishes `client/dist` |
| API | `api/index.js` wraps `server/app.js`, connects Mongoose lazily to Atlas, and returns a `503` JSON error if the database is unavailable |
| Routing | `/api/*` goes to the Express function; other routes serve the React SPA |
| Database | MongoDB Atlas free cluster, database `taskflow` |

### Vercel environment variables

```dotenv
MONGO_URI=mongodb+srv://<user>:<password>@<cluster-host>/taskflow?retryWrites=true&w=majority
JWT_SECRET=<long random secret>
JWT_EXPIRES_IN=7d
COOKIE_SAMESITE=lax
```

Vercel supplies `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL`; `server/app.js` adds both to the CORS allowlist. No `CLIENT_URL` or `VITE_API_URL` is needed for this single-origin deployment. `MONGO_URI` and `JWT_SECRET` are stored as Vercel secrets and are not in Git.

### MongoDB Atlas requirements

- A free cluster with a database user that can read and write the `taskflow` database.
- Network Access must allow `0.0.0.0/0` because Vercel function addresses change. Restrict this later on a plan with static egress or private networking.
- The connection string must include `/taskflow`; URL-encode special characters in the password.

### Redeploy

```bash
cd TaskFlow_mern_project_management
npx vercel --prod
```

For automatic deploys, push the repository to GitHub and connect it to the existing Vercel project. Full steps, logs and operational notes are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## 17. Known limitations

These are deliberate scope boundaries, not hidden defects:

1. **Single-owner workspace.** Projects and tasks are private to one user. `assignedTo` can be the owner or unassigned; team members, roles, invitations and shared projects are not implemented. Assigning a task to another registered user is rejected by the API.
2. **Changing a password does not revoke other sessions.** The current browser gets a fresh cookie, but other active JWT sessions remain valid until they expire (default 7 days), because tokens are stateless and there is no token-version/revocation store.
3. **No email verification or password reset flow.** There is no email provider integration.
4. **No committed frontend automated test suite.** Frontend workflows were verified through manual browser automation in the build environment; only the API has committed automated tests. No end-to-end tests are included in the repository.
5. **Project deletion fallback is not atomic.** On MongoDB Atlas/replica sets, task and project deletion run in a transaction. On a standalone MongoDB server, tasks are deleted first and the project second; if the second delete fails, the project could remain without tasks.
6. **Dropdown limits.** The task modal and task project filter load up to 50 projects. A user with more than 50 projects would not see every project in those dropdowns. Project details loads up to 1,000 tasks (20 pages of 50).
7. **Search is regex-based.** Name/title search is case-insensitive and safe against regex characters, but it is not MongoDB full-text search; leading-wildcard regexes can become slow at very large scale.
8. **Rate limiting is per process and in memory.** A multi-instance deployment needs a shared store such as Redis for consistent limits.
9. **No admin panel, audit log, attachments or notifications.**
10. **Modal focus is not trapped.** Dialogs support Escape, overlay click and focus on opening, but a full focus-trap loop is not implemented. A full accessibility audit has not been run.
11. **Timezone behaviour.** `completedAt` and the weekly chart use server local time for day boundaries, while dates displayed in the UI use the browser's local time. Date inputs are stored at local start/end of day to avoid off-by-one date display.
12. **Code0 activities are not yet completed.** See the next section. The application code itself was generated with Freebuff, not Code0.
13. **Free-tier hosting limits.** The live demo runs on Vercel Hobby and a MongoDB Atlas free cluster. Serverless function instances are stateless, so in-memory rate-limit counters are not shared across instances. Atlas free-tier storage is small (512 MB). Screenshots come from the local demo database, not the live account.

---

## 18. Future enhancements

- Team workspaces with project members, roles and real task assignment.
- Refresh-token rotation, token versioning and “log out of all devices”.
- Email verification, forgot-password and password reset.
- Automated frontend component and end-to-end tests in CI (for example Playwright or Cypress).
- Kanban drag-and-drop board and calendar view.
- Task comments, attachments, checklists and activity history.
- Reminder notifications and overdue digest emails.
- Full-text search with MongoDB Atlas Search.
- Shared rate-limit store, structured logging and monitoring.
- Export to CSV/PDF and recurring tasks.
- Accessibility audit and complete focus management in dialogs.

---

## 19. AI development experience

### What was built with AI, honestly

The application code, tests and documentation in this workspace were generated with **Freebuff**, an AI coding agent, in a cloud Linux environment. The agent also:

- Installed dependencies and fixed the issues found by the tests.
- Ran the backend tests, frontend lint and production build.
- Started the app against a local in-memory MongoDB instance.
- Exercised the real UI through browser automation and fixed three bugs found during that process.
- Captured the screenshots used in this README.

The candidate must still read the code, be able to explain every part of it, and complete the required **Code0** activities in VS Code before submitting. AI-generated code should not be submitted without independent understanding.

### Code0 was not used in this environment

The assessment requires using the **Code0 VS Code extension**. Code0 is a VS Code extension and was **not available in this cloud build environment**, so no Code0 prompts, suggestions or outcomes are claimed here. The [Code0 usage documentation](#20-code0-usage-documentation) and [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md) are deliberately structured templates to be filled in **only after actually using Code0**.

Do not replace this note with fabricated results. A reviewer may ask you to explain the prompts and the code you changed.

### What was independently verified

| Area | Verification |
| --- | --- |
| API behaviour | 39 Vitest/Supertest tests across auth, projects, tasks and dashboard |
| Client build | `npm run build` exits 0 with code-split chunks |
| Client lint | `npm run lint` exits 0 with no warnings |
| Browser workflows | Registration, CRUD, filters, status change, profile, password change, logout/login, protected routes and reload persistence |
| Mobile layout | 390×844 viewport; drawer navigation; no horizontal overflow on checked pages |
| Issues found | Mongoose projection `500`, profile name-only update bug, wrong-password logout bug; all fixed and re-tested |

---

## 20. Code0 usage documentation

> **Status: template only — not yet performed.** Complete these activities with the real Code0 extension in VS Code, then fill in the four evidence fields below and the matching sections in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md). Only document activities you actually did.

Suggested activity plan (each can be done against the finished code, and should lead to at least one verified code improvement or confirmed understanding):

| # | Activity | Suggested prompt | Status |
| --- | --- | --- | --- |
| 1 | Architecture understanding | “Explain the TaskFlow MERN architecture. Trace a request from the React register form through Express, middleware, validation and MongoDB, and point out any weaknesses.” | Not done |
| 2 | React component review | “Review `TaskModal.jsx` and `TaskCard.jsx`. Suggest concrete improvements to state handling, accessibility and validation, and explain why.” | Not done |
| 3 | REST API review | “Review the Express project and task controllers for validation, authorization and error-handling gaps. Suggest specific changes.” | Not done |
| 4 | MongoDB integration and debugging | “Inspect the Mongoose models and task aggregation. Find schema, query or relationship issues and suggest fixes with explanations.” | Not done |
| 5 | Testing and refactoring | “Review the task list aggregation and dashboard calculations for edge cases. Suggest refactors and additional test cases.” | Not done |

For each activity, record these fields after you actually run it:

```markdown
### Activity N — <short title>

- **Goal:**
- **What I asked Code0 (exact prompt):**
- **What Code0 suggested or generated:**
- **What I independently checked (files, commands, tests, browser):**
- **What I changed or kept, and why:**
- **Final outcome and evidence (test output, screenshot, commit):**
```

A structured five-activity log is ready in [docs/AI_DEVELOPMENT_LOG.md](docs/AI_DEVELOPMENT_LOG.md).

---

## 21. Submission checklist

| Item | Status |
| --- | --- |
| Functional MERN application | Done — verified locally and on the live deployment |
| React.js frontend | Done |
| Node.js + Express.js backend | Done |
| MongoDB integration (Mongoose) | Done — API verified against the Atlas free cluster |
| JWT authentication and validation | Done |
| Tested APIs and workflows | Done — 39 local API tests, 20 live deployment checks, browser checks |
| Public GitHub repository | **Done** — [RohitKhobare/TaskFlow_mern_project_management](https://github.com/RohitKhobare/TaskFlow_mern_project_management) |
| Professional README and docs | Done |
| Application screenshots | Done — in `screenshots/` |
| Code0 usage documentation (3–5 activities) | **Not done** — template ready; complete with real Code0 sessions before submission |
| Deployment / demo link | **Done** — [taskflow-mern-project-management.vercel.app](https://taskflow-mern-project-management.vercel.app) |
| Independent understanding of every component | **Candidate action** — review the code and the technical notes below |

### GitHub repository

Public repository: **[RohitKhobare/TaskFlow_mern_project_management](https://github.com/RohitKhobare/TaskFlow_mern_project_management)**

```bash
git clone https://github.com/RohitKhobare/TaskFlow_mern_project_management.git
cd TaskFlow_mern_project_management
```

The repository contains the application source, deployment configuration, tests, screenshots, documentation and `.env.example` files. It does not contain `server/.env`, `client/.env`, `node_modules/`, `dist/`, `.vercel/` or generated ZIP files. The only read-only secret is the live `MONGO_URI` and `JWT_SECRET`, which stay in Vercel.

Suggested follow-up commits after completing real Code0 work:

- `docs: record verified Code0 development activities`
- `fix: apply Code0 review findings to task validation`
- `test: add cases identified during Code0 review`

---

## 22. Technical notes for the interview

Be ready to explain these decisions in your own words:

- **Why cookies + CSRF instead of putting JWT in localStorage?** An HTTP-only cookie is not readable by JavaScript, which reduces token theft from XSS. Cookies are sent automatically, so a CSRF defence is needed; TaskFlow uses a double-submit cookie and matching `X-CSRF-Token` header.
- **How does ownership protection work?** `protect` loads the user from the JWT. Every project/task query includes `owner: req.user._id`, and update/delete queries also filter by owner. A different user gets `404`.
- **Why is validation in two places?** express-validator gives clear field-level `422` responses at the API boundary. Mongoose adds schema-level guarantees and date-range checks before data reaches MongoDB.
- **Why an aggregation pipeline for tasks?** It lets priority sort in logical order (using a computed weight), supports population of project and assignee, and returns paged items and total count in one database round trip.
- **How are dashboard statistics kept real?** `/api/dashboard/stats` and `/api/dashboard/activity` query the logged-in user's projects and tasks and calculate every number on the server. The React dashboard only renders the response.
- **What happens when a project is deleted?** On a replica set or Atlas, a transaction deletes its tasks and the project together. On standalone MongoDB, the controller falls back to deleting tasks first, then the project, to avoid orphaned tasks.
- **Why can a task be assigned only to “Me” or “Unassigned”?** This is a single-owner workspace. Allowing assignment to arbitrary users without shared-project access control would create misleading or insecure behaviour.
- **What did testing find?** See the three bugs in [Testing](#15-testing): a Mongoose projection error, a profile-only update bug, and an incorrect `401` that caused an unwanted logout.

---

## License

This project was created for a technical assessment. Add a license if you plan to publish or reuse it.
