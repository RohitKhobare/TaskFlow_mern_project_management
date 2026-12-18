# AI Development Log

This file separates **what was actually done with AI** from **what still needs to be done with Code0**. Do not fabricate Code0 prompts or results.

## 1. Honest status

| Tool | Status | What it was used for |
| --- | --- | --- |
| **Freebuff** (AI coding agent in a cloud Linux workspace) | Used | Generated the application code, tests and documentation; installed dependencies; ran tests, lint and build; started the app with a local in-memory MongoDB; exercised the UI with browser automation; found and fixed three bugs; captured screenshots |
| **Code0** VS Code extension (`frigga.code0`) | **Not used yet** | Code0 is a VS Code extension and was not available in the cloud build environment. The five activities below are templates for the candidate to complete in VS Code |

The assessment requires Code0 usage and 3–5 documented activities. Before submitting, the candidate must:

1. Install the Code0 extension in VS Code:
   <https://marketplace.visualstudio.com/items?itemName=frigga.code0>
2. Open this repository in VS Code and confirm Code0 is working.
3. Perform the five activities below (or a different set of five real activities).
4. Record the exact prompts, a summary of Code0's output, what was independently checked, what changed and the final outcome.
5. Update this file and section 20 of `README.md`.
6. Commit the real changes and evidence.

Only document activities that were actually completed. If Code0 suggests something that is wrong or unnecessary, record that too — verifying and rejecting a suggestion is a valid engineering outcome.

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
- The candidate still owns the Vercel and Atlas accounts and must complete the Code0 section in VS Code.

## 3. Code0 activity log (to complete)

> **Status: NOT COMPLETED — none of these activities have been performed with Code0 yet.**  
> The prompts below are suggestions. Use them as a starting point, or write your own. Replace every `[TODO]` with real evidence.

### Activity 1 — Application architecture and request tracing

- **Goal:** Confirm understanding of the full MERN request flow and identify any architectural gaps.
- **Suggested prompt:**
  > Analyze my TaskFlow MERN project. Explain the folder structure and trace a request from the React registration form through Express middleware, validation, the controller and MongoDB. Point out any architectural weaknesses or missing error handling.
- **What I asked Code0 (exact prompt):** `[TODO: paste the exact prompt]`
- **What Code0 suggested or generated:** `[TODO: summarize the response; include file names and key points]`
- **What I independently checked:** `[TODO: files read, commands run, tests run, browser checks]`
- **What I changed or kept, and why:** `[TODO: list edits, or explain why no code change was needed]`
- **Final outcome and evidence:** `[TODO: test output, commit hash, screenshot or note]`
- **Status:** Not done

### Activity 2 — React component review

- **Goal:** Improve a reusable component's state handling, accessibility or validation.
- **Suggested prompt:**
  > Review `client/src/components/TaskModal.jsx` and `client/src/components/TaskCard.jsx`. Suggest concrete improvements to form state, validation, accessibility and responsive behaviour. Explain each suggestion and show the exact code changes.
- **What I asked Code0 (exact prompt):** `[TODO]`
- **What Code0 suggested or generated:** `[TODO]`
- **What I independently checked:** `[TODO: lint, build, browser test of create/edit task, keyboard/Escape checks]`
- **What I changed or kept, and why:** `[TODO]`
- **Final outcome and evidence:** `[TODO]`
- **Status:** Not done

### Activity 3 — Backend API and authorization review

- **Goal:** Check project/task controllers for validation, ownership and error-handling gaps.
- **Suggested prompt:**
  > Review `server/controllers/projectController.js`, `server/controllers/taskController.js` and their validators. Look for missing validation, authorization gaps, inconsistent status codes or error-handling problems. Suggest specific fixes and explain the security impact.
- **What I asked Code0 (exact prompt):** `[TODO]`
- **What Code0 suggested or generated:** `[TODO]`
- **What I independently checked:** `[TODO: relevant Vitest tests, Postman or cURL checks, ownership checks with a second account]`
- **What I changed or kept, and why:** `[TODO]`
- **Final outcome and evidence:** `[TODO]`
- **Status:** Not done

### Activity 4 — MongoDB integration and debugging

- **Goal:** Validate schemas, indexes, relationships and the task aggregation pipeline.
- **Suggested prompt:**
  > Analyze my Mongoose models (`User.js`, `Project.js`, `Task.js`) and the task list aggregation in `taskController.js`. Identify schema, index, query or relationship issues. Explain how ownership and project deletion are handled, and suggest corrections if needed.
- **What I asked Code0 (exact prompt):** `[TODO]`
- **What Code0 suggested or generated:** `[TODO]`
- **What I independently checked:** `[TODO: model files, test output, database queries, deletion behaviour]`
- **What I changed or kept, and why:** `[TODO]`
- **Final outcome and evidence:** `[TODO]`
- **Status:** Not done

### Activity 5 — Testing and refactoring

- **Goal:** Add or improve tests for edge cases and refactor duplicated logic.
- **Suggested prompt:**
  > Review the TaskFlow backend tests and the dashboard calculations. Identify important untested edge cases, suggest additional test cases, and point out any refactoring that would make the code easier to maintain without changing behaviour.
- **What I asked Code0 (exact prompt):** `[TODO]`
- **What Code0 suggested or generated:** `[TODO]`
- **What I independently checked:** `[TODO: run npm test before and after, inspect failures, confirm no behaviour change]`
- **What I changed or kept, and why:** `[TODO]`
- **Final outcome and evidence:** `[TODO: test counts before/after, commit hash]`
- **Status:** Not done

## 4. Candidate verification checklist

Before submitting, confirm:

- [ ] Code0 extension is installed and working in VS Code.
- [ ] At least three (ideally five) activities were actually performed with Code0.
- [ ] Exact prompts are recorded, not paraphrased after the fact.
- [ ] Each activity includes what was independently checked (files, commands, tests or browser steps).
- [ ] At least one activity led to a verified code or test improvement, or a clearly explained decision to keep the code unchanged.
- [ ] `README.md` section 20 and this file contain matching, truthful records.
- [ ] `npm test`, `npm run lint` and `npm run build` still pass after any Code0-assisted changes.
- [ ] No secrets, `.env` files or `node_modules` are committed.
- [ ] The candidate can explain every component of the implementation without reading from the AI output.
