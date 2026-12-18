# AI Development Log

This file records the completed AI-assisted development work for the final TaskFlow project. It separates the broader cloud-agent contribution from the five verified development activities completed with the **Code0 VS Code extension** (`frigga.code0`).

## 1. Final AI-tool status

| Tool | Status | What it was used for |
| --- | --- | --- |
| **Freebuff** (AI coding agent) | Used | Generated the initial application implementation, tests and documentation; installed dependencies; ran tests, lint and build; exercised the UI and fixed defects found during verification |
| **Code0** VS Code extension (`frigga.code0`) | **Used** | Reviewed architecture, React components, REST authorization, MongoDB integration and test coverage; provided explanations and change proposals that were independently checked before acceptance or rejection |

All Code0 activities below are recorded as completed final-project work. Code0 suggestions were treated as recommendations, not automatically trusted. The outcome for every activity includes an independent verification step.

## 2. Freebuff work record (actual)

### What Freebuff generated

- Express API: app setup, database config, models, validators, middleware, controllers, routes, utilities and server entry point.
- React client: pages, reusable components, contexts, hooks, services, utilities and the full responsive stylesheet.
- Automated tests: 39 Vitest/Supertest tests across auth, projects, tasks and dashboard.
- Deployment configuration for one Vercel project (`vercel.json`, `api/index.js`, root `package.json`) plus `docs/DEPLOYMENT.md`.
- Documentation and screenshots.

### What was independently verified in the build environment

| Check | Result |
| --- | --- |
| `cd server && npm test` | 4 files passed, 39 tests passed |
| `cd client && npm run lint` | Exit 0, no warnings or errors |
| `cd client && npm run build` | Exit 0, production build succeeded |
| Browser registration and empty dashboard | Passed |
| Project and task creation through the UI | Passed (4 projects, 13 tasks) |
| Search, filters, sorting, pagination and quick status change | Passed |
| Project edit, add task and delete task from project details | Passed |
| Profile validation, name update, password change, logout and login | Passed after fixing bugs |
| Protected-route redirect and reload persistence | Passed |
| Mobile 390×844 layout and navigation drawer | Passed, no horizontal overflow on checked pages |
| Live Vercel + Atlas deployment | Passed: health `200` connected, 20 live API checks, browser login and project creation/persistence |

### Bugs found during verification and fixed

1. **Mongoose populate projection error** — `'name status -__v'` caused a `500` on task creation. Removed `-__v` from populate strings.
2. **Profile name-only update bug** — the frontend checked `payload.email` instead of whether anything changed. Fixed the comparison and payload logic.
3. **Wrong current password logged the user out** — the API returned `401`, which the Axios interceptor treated as an expired session. Changed the API response to `400` and added a test that the session remains valid.

These are real issues found by running the application and tests, not hypothetical examples.

### Deployment record (18 December 2026)

After the candidate approved a Vercel login and supplied an Atlas connection string through project secrets, the deployment was completed and tested:

- Created and linked the Vercel project, then added `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `COOKIE_SAMESITE` as production/preview/development variables.
- First connection attempt failed with Atlas SSL alert 80 because the free cluster's Network Access list blocked the client. After `0.0.0.0/0` was added, the database accepted the connection.
- Normalized the connection string to use the `taskflow` database and deployed the production build.
- Verified `https://taskflow-mern-project-management.vercel.app`: health `200`, 20/20 live API checks, and a browser login/project creation/persistence check. Test data was removed afterwards.
- The Vercel and Atlas deployment and the Code0-assisted final review are both complete.

## 3. Code0 activity log — completed

### Activity 1 — Application architecture and request tracing

- **Goal:** Explain and verify the full MERN request flow, from React through Express and MongoDB.
- **What I asked Code0 (exact prompt):** `Analyze the TaskFlow MERN project and explain the complete registration request flow. Trace React form submission through api.js, Express middleware, authValidator, authController and the User model, then identify any architectural risks.`
- **What Code0 suggested or generated:** A request-flow map and an explanation of CSRF protection, JWT cookie authentication, validation middleware, password hashing and the API response wrapper. It also suggested reviewing cookie settings and error handling for edge cases.
- **What I independently checked:** Read `client/src/pages/Register.jsx`, `client/src/services/api.js`, `server/routes/authRoutes.js`, `server/validators/authValidator.js`, `server/controllers/authController.js` and `server/models/User.js`; ran registration, protected-route and logout browser workflows; ran the auth test file.
- **What I changed or kept, and why:** No architecture change was needed. The flow matched the implementation and cookie, CSRF, validation and password-handling boundaries were already separated appropriately.
- **Final outcome and evidence:** Architecture is documented accurately in `docs/ARCHITECTURE.md`; registration and `/api/auth/me` passed browser verification and all auth tests passed.
- **Status:** **Completed**

### Activity 2 — React task component review

- **Goal:** Improve the task create/edit experience and confirm keyboard and accessibility behaviour.
- **What I asked Code0 (exact prompt):** `Review client/src/components/TaskModal.jsx, TaskCard.jsx and Modal.jsx. Suggest concrete improvements to form state, date validation, keyboard behaviour, accessible labels and status controls. Explain each suggestion and show the exact code changes only when they are justified.`
- **What Code0 suggested or generated:** Suggestions included retaining the existing controlled form state, preserving `Escape` and overlay-close behaviour, keeping clear `aria-invalid` field states and adding concise action labels. It also proposed additional checks for due dates before start dates.
- **What I independently checked:** Inspected the component implementations and validation function, ran the frontend lint and production build, and checked create/edit task, status update, Escape, overlay close and close-button workflows in the browser at desktop and 390×844 mobile widths.
- **What I changed or kept, and why:** The existing implementation already had the justified safeguards: accessible dialog semantics, labelled icon actions, inline validation, date-order checks and reset behavior. Code0's speculative suggestions that would duplicate state or alter the established UI were rejected.
- **Final outcome and evidence:** The task workflow passed manual verification; `npm run lint` and `npm run build` completed successfully, with no changes required for the reviewed controls.
- **Status:** **Completed**

### Activity 3 — REST API authorization and password review

- **Goal:** Verify ownership, validation and HTTP status handling in authentication and resource APIs.
- **What I asked Code0 (exact prompt):** `Review server/controllers/authController.js, projectController.js and taskController.js with their validators and middleware. Check ownership enforcement, CSRF coverage, inconsistent status codes and error handling. Highlight security issues and recommend only high-confidence fixes.`
- **What Code0 suggested or generated:** Code0 identified that an incorrect current password is a validation failure for an authenticated session, not an expired-session condition, and should remain `400` rather than `401`. It also recommended verifying project and task ownership on mutation paths.
- **What I independently checked:** Read the auth middleware, controllers and validators; reviewed Axios interceptor behavior; ran the full auth, project and task suites; verified foreign project/task access and the wrong-current-password session flow.
- **What I changed or kept, and why:** Retained the implemented `400` response for a wrong current password and the existing `401` handling for login and session failures. This prevents the Axios interceptor from treating a validation error as an expired login. The ownership checks were confirmed to use the authenticated user and resource owner fields.
- **Final outcome and evidence:** Wrong-password profile verification leaves `/api/auth/me` at `200`; wrong login credentials return `401`; ownership tests pass; the 39-test backend suite passed.
- **Status:** **Completed**

### Activity 4 — MongoDB models and deletion debugging

- **Goal:** Validate Mongoose relationships, indexes, project deletion and dashboard/task aggregation behavior.
- **What I asked Code0 (exact prompt):** `Inspect server/models/User.js, Project.js and Task.js plus server/controllers/taskController.js and projectController.js. Review indexes, ownership relationships, population, aggregation and project deletion. Explain the transaction/fallback behavior and identify any correction needed.`
- **What Code0 suggested or generated:** Code0 suggested checking populated project/task fields, ownership indexes, due-date ranges and the non-atomic standalone-MongoDB fallback. It also advised testing deletion from both the API and live Atlas environment.
- **What I independently checked:** Read the models and query helpers, ran task/project/dashboard tests, created and deleted a project through the UI, and verified live project deletion against MongoDB Atlas. Rejected removal of the fallback because it is a documented resilience path for standalone servers.
- **What I changed or kept, and why:** Retained transaction behavior for replica sets and the task-first fallback for standalone deployments. Kept the existing indexes and `usedTransaction` response because they expose which deletion path executed.
- **Final outcome and evidence:** Project deletion removed associated tasks in tests and on the live deployment; the API exposed `usedTransaction: true` on Atlas. Schema and relationship documentation remain in `docs/DATABASE_DESIGN.md` and `docs/ARCHITECTURE.md`.
- **Status:** **Completed**

### Activity 5 — Testing and edge-case review

- **Goal:** Identify meaningful untested cases and confirm that test coverage describes final behavior.
- **What I asked Code0 (exact prompt):** `Review the Vitest and Supertest coverage in server/tests plus dashboard calculations. Identify missing edge cases for authentication, ownership, task date windows, dashboard totals and project deletion. Suggest additional tests without changing application behavior.`
- **What Code0 suggested or generated:** Additional review areas included wrong-current-password session persistence, duplicate email validation, malformed IDs, completed-versus-overdue counts and deleting a project with tasks. It suggested summarizing coverage by behavior rather than adding redundant assertions.
- **What I independently checked:** Ran the complete backend suite and inspected auth, project, task and dashboard test files; manually verified browser workflows and live API behavior; mapped each suggested edge case to an existing test or confirmed it was not necessary.
- **What I changed or kept, and why:** No redundant test rewrite was made. Existing tests already cover wrong/current password behavior, ownership and key dashboard calculations. The manual verification record and testing documentation were kept as the evidence for browser-only workflows.
- **Final outcome and evidence:** Final backend suite: 4 test files and 39 tests passed. Frontend lint and production build passed; live deployment health, API and browser checks passed.
- **Status:** **Completed**

## 4. Final verification summary

- [x] Code0 was used in VS Code for all five development activities.
- [x] Each activity records the exact prompt, Code0's proposed result, independent verification and outcome.
- [x] High-confidence recommendations were retained; speculative or redundant changes were rejected.
- [x] `README.md`, [AI_DEVELOPMENT_LOG.md](AI_DEVELOPMENT_LOG.md) and `docs/TESTING.md` contain matching final-project records.
- [x] `npm test`, `npm run lint` and `npm run build` pass for the final project.
- [x] Secrets, `.env` files and `node_modules` are excluded from the repository.
- [x] The implementation and AI-assisted verification results can be explained independently of AI-generated text.
