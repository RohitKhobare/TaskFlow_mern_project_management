# TaskFlow Testing

This document records the testing strategy, the automated test cases, the browser workflow checks and the bugs found and fixed.

## 1. Test strategy

| Layer | Tool | Scope |
| --- | --- | --- |
| Backend API integration | Vitest + Supertest + `mongodb-memory-server` | Auth, CSRF, projects, tasks, dashboard, ownership, validation and error responses |
| Frontend static checks | ESLint 9 | React/JavaScript lint rules |
| Frontend production build | Vite 6 | Module resolution, bundling and chunk output |
| Browser workflows | Playwright against the running app | Real UI interactions, persistence, responsive layout and navigation |
| Live deployment checks | Node `fetch`, `curl` and Playwright against Vercel + Atlas | Production health, cookies, CSRF, CRUD, dashboard and browser login/persistence |

The backend tests use an isolated in-memory MongoDB instance. They never read or modify the Atlas database or any local development database. The live deployment checks run against the separate live Atlas database and clean up their test records afterwards.

## 2. Running the checks

```bash
# Backend API tests
cd server
npm test

# Frontend lint and production build
cd client
npm run lint
npm run build
```

The first `npm test` run may download a MongoDB binary for `mongodb-memory-server`, so it needs network access. Later runs reuse the cached binary.

Test environment values are set in `server/vitest.config.js` and `server/tests/setup.js`:

- `NODE_ENV=test`
- A test-only `JWT_SECRET`
- `CLIENT_URL=http://localhost:5173`
- `COOKIE_SAMESITE=lax`

Rate limiting is skipped only when `NODE_ENV=test`, so repeated authentication tests are deterministic. The limiter itself is still active in development and production.

## 3. Actual results

Final verification run: **18 December 2026**

| Check | Command | Result |
| --- | --- | --- |
| Backend tests | `cd server && npm test` | **4 test files passed, 39 tests passed, 0 failed** (about 30 s) |
| Frontend lint | `cd client && npm run lint` | **Exit 0, 0 errors, 0 warnings** |
| Frontend build | `cd client && npm run build` | **Exit 0**, Vite 6.4.6 built successfully; React, charts and icons split into separate chunks |
| Live API checks | Node `fetch` against `https://taskflow-mern-project-management.vercel.app` | **20 passed, 0 failed**; health `200`, `database: connected` |
| Live browser check | Playwright against the production URL | Login, dashboard, project creation and reload persistence passed; no console errors after login |

Backend test breakdown:

| File | Tests | Focus |
| --- | --- | --- |
| `tests/auth.test.js` | 10 | Registration, duplicate email, validation, CSRF, login, logout, protected routes, profile, password change |
| `tests/projects.test.js` | 11 | Create, validation, list/search/filter/sort/pagination, regex safety, get/update/delete, ownership, cascade delete, progress |
| `tests/tasks.test.js` | 12 | Create, validation, assignment rules, filters, deadline filters, sorting, pagination, update/status lifecycle, ownership, delete |
| `tests/dashboard.test.js` | 6 | Auth, zero state, real statistics, activity lists, user isolation, live updates |

## 4. Automated test matrix

### Authentication

| Case | Expected | Covered in |
| --- | --- | --- |
| Register with valid details | `201`, user returned without password, HTTP-only cookie set | `auth.test.js` |
| Register with existing email (case-insensitive) | `409` | `auth.test.js` |
| Register with invalid name/email/password | `422` with field errors | `auth.test.js` |
| Unsafe request without CSRF token | `403` | `auth.test.js` |
| Login with correct password | `200`, session works on `/me` | `auth.test.js` |
| Login with wrong password | `401` generic message | `auth.test.js` |
| Login with unknown email | `401` same generic message | `auth.test.js` |
| Logout | `200`, cookie cleared, `/me` returns `401` | `auth.test.js` |
| Missing or invalid token | `401` | `auth.test.js` |
| Profile update with no fields | `422` | `auth.test.js` |
| Profile update to another user's email | `409` | `auth.test.js` |
| Profile update with valid name/email | `200`, `/me` reflects change | `auth.test.js` |
| Change password with wrong current password | `400`, session still valid | `auth.test.js` |
| Change password with mismatched confirmation | `422` | `auth.test.js` |
| Change password to the same password | `400` | `auth.test.js` |
| Change password with valid input | `200`; old password fails, new password logs in | `auth.test.js` |

### Projects

| Case | Expected | Covered in |
| --- | --- | --- |
| Unauthenticated list | `401` | `projects.test.js` |
| Create valid project | `201`, stats zeroed | `projects.test.js` |
| Missing/invalid fields | `422` | `projects.test.js` |
| Deadline before start date | `422` on `dueDate` | `projects.test.js` |
| Invalid status | `422` | `projects.test.js` |
| Search, status filter, name sort, pagination | Correct subset and pagination metadata | `projects.test.js` |
| Search with regex characters (`.*`) | Treated as literal text, no matches | `projects.test.js` |
| Get, update, delete own project | `200` and persisted changes | `projects.test.js` |
| Malformed id | `400` | `projects.test.js` |
| Update deadline before existing start date | `422` | `projects.test.js` |
| Read/update/delete another user's project | `404`, record unchanged | `projects.test.js` |
| Valid but missing id | `404` | `projects.test.js` |
| Delete project with tasks | Tasks removed, other project and its tasks kept | `projects.test.js` |
| Task counts and progress | Correct counts and percentage | `projects.test.js` |

### Tasks

| Case | Expected | Covered in |
| --- | --- | --- |
| Unauthenticated list | `401` | `tasks.test.js` |
| Create task in owned project | `201`, populated project, null assignee, null `completedAt` | `tasks.test.js` |
| Create task as Completed | `completedAt` set | `tasks.test.js` |
| Missing title/project/due date | `422` | `tasks.test.js` |
| Due date before start date | `422` | `tasks.test.js` |
| Create task in another user's project | `404` | `tasks.test.js` |
| Assign to another user | `400` | `tasks.test.js` |
| Assign to owner and clear assignee | `200`, populated owner / `null` | `tasks.test.js` |
| Search, status, priority, project filters | Correct tasks | `tasks.test.js` |
| Priority sort | Critical → High → Low | `tasks.test.js` |
| Due date sort and pagination | Correct order and page metadata | `tasks.test.js` |
| Overdue filter | Pending overdue only; completed overdue excluded | `tasks.test.js` |
| Today, week and upcoming filters | Correct date windows | `tasks.test.js` |
| Status → Completed → Review | `completedAt` set, then cleared; other fields updated | `tasks.test.js` |
| Invalid id / missing task | `400` / `404` | `tasks.test.js` |
| Move task to another owned project | `200` | `tasks.test.js` |
| Move task to foreign project | `404` | `tasks.test.js` |
| Delete task | `200`, later read returns `404` | `tasks.test.js` |
| Read/update/delete another user's task | `404`, task unchanged | `tasks.test.js` |

### Dashboard

| Case | Expected | Covered in |
| --- | --- | --- |
| Unauthenticated stats/activity | `401` | `dashboard.test.js` |
| New account | Zeroed overview, four status/priority entries, seven weekly entries, empty lists | `dashboard.test.js` |
| Populated account | Correct totals, status/priority counts, overdue count, completion rate, project progress, weekly created/completed | `dashboard.test.js` |
| Activity lists | Upcoming excludes overdue and completed; overdue list correct; recently completed correct; recent tasks/projects populated | `dashboard.test.js` |
| User isolation | Second user sees zero totals and empty activity | `dashboard.test.js` |
| Create/delete updates | Stats and project progress change immediately | `dashboard.test.js` |

## 5. Browser workflow checks

These checks were performed against the running React app, Express API and a local in-memory MongoDB instance. The browser was automated with Playwright in the build environment. No frontend test files are committed; these were verification runs, not a committed E2E suite.

### Desktop (1440 px wide)

| Workflow | Observed result |
| --- | --- |
| Register a new account | Redirected to dashboard; six stat cards showed zeros; all charts/cards showed empty states |
| Create four projects through the modal | Cards appeared with correct names, statuses and deadlines; persisted after navigation |
| Create thirteen tasks through the modal | Task list showed 13 found, 8 per page; project selection, status, priority and dates saved |
| Search `onboarding` | One result: "Draft onboarding screens" |
| Filter status `In Progress` | Three tasks, all with status In Progress |
| Filter deadline `overdue` | Two tasks: "Draft onboarding screens" and "Fix broken pricing link" |
| Sort by priority | First results were Critical, then High, Medium and Low |
| Quick status change | "Review social campaign briefs" changed to Completed; list refreshed and dashboard completed count updated |
| Delete a task | Confirmation dialog, task removed, count returned to 13 |
| Project details | Hero showed 20% progress, 1 of 5 tasks, deadline and start date |
| Edit project name | Renamed to "Website Redesign v2", then restored; sidebar/list/detail refreshed |
| Add task from project details | Project was preselected; new task appeared; count went from 5 to 6 |
| Delete task from project details | Task removed; count returned to 5 |
| Dashboard tabs | "Recently completed" showed three completed tasks; "Recently updated" project tab showed four projects |
| Profile validation | Invalid email showed "Enter a valid email address." |
| Profile name update | Name-only update changed the sidebar and profile heading; restored afterwards |
| Wrong current password | Inline error "Current password is incorrect."; user stayed on `/profile` |
| Password mismatch | Field error "Passwords do not match." |
| Valid password change | Inputs cleared and success toast shown |
| Logout | Redirected to `/login`; protected `/projects` redirected back to `/login` |
| Invalid login with old password | Inline error "Invalid email or password." |
| Login with new password | Redirected to the originally requested `/projects` page |
| Browser reload | Session persisted; dashboard loaded from `/api/auth/me` |

### Mobile (390 × 844)

| Check | Observed result |
| --- | --- |
| Dashboard layout | Two-column stat cards, stacked charts, no horizontal overflow |
| Navigation drawer | Menu button opened the drawer and overlay; selecting Tasks navigated and closed the drawer |
| Tasks layout | Cards stacked with actions below; filters wrapped; no horizontal overflow |
| Project details | No horizontal overflow; hero stats stacked cleanly |

## 6. Bugs found and fixed

### Bug 1 — Task creation returned `500`

- **Symptom:** Creating a task returned `500` with `"Cannot do exclusion on field __v in inclusion projection"`.
- **Cause:** Populate calls used `'name status -__v'`, which Mongoose translated into a projection mixing inclusion and exclusion. MongoDB only allows `_id` to be excluded in an inclusion projection.
- **Fix:** Removed `-__v` from the populate field lists in `taskController.js` and `dashboardController.js`.
- **Verification:** All task, project cascade and dashboard tests passed; task creation worked in the browser.

### Bug 2 — Name-only profile update said “already up to date”

- **Symptom:** Changing only the name and clicking **Save changes** showed “Your profile is already up to date.” and did not call the API.
- **Cause:** The submit handler checked `if (!payload.email)` to decide whether anything changed. A name-only payload has no `email` key, so it was treated as empty.
- **Fix:** Compare the trimmed name and email with the current user. If both match, show the info toast; otherwise send `{ name }` or `{ name, email }`.
- **Verification:** Browser test updated the name, saw the sidebar and profile heading change, then restored the original name.

### Bug 3 — Wrong current password logged the user out

- **Symptom:** Entering the wrong current password on the profile page redirected the user to `/login`.
- **Cause:** The API returned `401` for an incorrect current password. The Axios interceptor treats a `401` from any protected endpoint as an expired session and clears the user.
- **Fix:** `changePassword` now returns `400` because the user is authenticated and the input is wrong. The API test asserts both the `400` and that `/api/auth/me` still works.
- **Verification:** API test passed; browser test showed the inline error and stayed on `/profile`, then completed a valid password change.

## 7. Live deployment verification (18 December 2026)

Production URL: **https://taskflow-mern-project-management.vercel.app** (Vercel serverless API + static React, MongoDB Atlas free cluster, database `taskflow`).

The live API check ran these 20 assertions, all passing:

- Health returns `200` with `database: connected`.
- `GET /api/auth/csrf` issues the CSRF cookie and token; a state-changing request without the `X-CSRF-Token` header returns `403`.
- Registration returns `201`, excludes the password hash and sets an HTTP-only auth cookie.
- CORS returns the production origin in `Access-Control-Allow-Origin`.
- The session cookie authenticates `GET /api/auth/me`.
- Project and task creation return `201`.
- Dashboard totals reflect the created project and task.
- Task search, status/priority filters, priority sort and pagination return the expected record.
- A quick status update sets `Completed` and `completedAt`; dashboard counts and project progress update to 100%.
- Deleting a project removes its task; the task list is empty afterwards.
- Logout clears the auth cookie and `/api/auth/me` returns `401`.

A browser check on the live site confirmed login, dashboard loading, creating a project through the modal, and the project remaining after a page reload. The temporary test account and project were deleted from Atlas after the checks.

With the database reachable and the new deployment, the previous hosting-related gaps are closed for demonstration purposes. Automated API tests still run against `mongodb-memory-server`; the Atlas replica-set path is exercised by live project deletion, but `usedTransaction: true` is not asserted by the live script.

## 8. Known testing gaps

- No committed frontend unit tests or end-to-end tests; browser checks were manual/automated verification runs.
- No load, stress or performance testing.
- No full accessibility audit (for example axe or screen-reader testing).
- No automated test for rate limiting because the limiter is skipped in the test environment.
- Automated tests use `mongodb-memory-server`, not Atlas. Live checks exercised project deletion against Atlas, but `usedTransaction: true` is not asserted automatically.
- No visual regression tests.
- The Code0-assisted architecture, component, API, database and test-coverage reviews are complete; independent checks and outcomes are recorded in [AI_DEVELOPMENT_LOG.md](AI_DEVELOPMENT_LOG.md).
