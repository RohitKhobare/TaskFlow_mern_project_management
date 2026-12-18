# TaskFlow Deployment Guide

TaskFlow is deployed live at:

**https://taskflow-mern-project-management.vercel.app**

It runs as **one Vercel project** with a free **MongoDB Atlas** database. The React frontend and the Express API share one origin, so cookies are first-party and no separate frontend/backend proxy is needed.

## 1. Production topology

```text
Browser
  │  https://taskflow-mern-project-management.vercel.app
  ▼
Vercel project: taskflow-mern-project-management
  ├── Static files: client/dist (React + Vite build)
  └── Function: /api/* -> api/index.js -> server/app.js
                                 │
                                 ▼
                    MongoDB Atlas free cluster (taskflow database)
```

- The browser calls `/api/*` on the same origin.
- `vercel.json` sends `/api/:path*` to the Express function and sends other routes to the React SPA.
- `api/index.js` opens a cached Mongoose connection to Atlas and forwards each request to the existing Express app.
- If Atlas is unavailable, the function returns `503` with a safe JSON message.

## 2. Repository files used for deployment

| File | Purpose |
| --- | --- |
| `vercel.json` | Install and build commands, output folder, function settings, rewrites and region (`bom1`) |
| `api/index.js` | Vercel serverless entry point. Connects to MongoDB lazily and delegates to `server/app.js` |
| `package.json` | Root metadata and the API runtime dependencies that Vercel bundles with the function |
| `package-lock.json` | Locks the root API dependency versions |
| `client/` | React/Vite frontend built to `client/dist` |
| `server/` | Express application, models, controllers, middleware and tests |

`server/app.js` adds `VERCEL_URL` and `VERCEL_PROJECT_PRODUCTION_URL` to the CORS allowlist automatically. In production, `trust proxy` is enabled and cookies are `Secure` and `SameSite=Lax`.

## 3. Vercel project settings

| Setting | Value |
| --- | --- |
| Project | `taskflow-mern-project-management` |
| Plan | Hobby (free) |
| Install command | `npm ci --prefix server && npm ci --prefix client` (Vercel also installs root API dependencies) |
| Build command | `npm run build --prefix client` |
| Output directory | `client/dist` |
| Function entry | `api/index.js` |
| Function region | `bom1` (Mumbai) |
| Function max duration | 30 seconds |

### Environment variables

Stored in Vercel for Production, Preview and Development:

```dotenv
MONGO_URI=mongodb+srv://<user>:<password>@<cluster-host>/taskflow?retryWrites=true&w=majority
JWT_SECRET=<long random secret>
JWT_EXPIRES_IN=7d
COOKIE_SAMESITE=lax
```

Notes:

- Vercel sets `NODE_ENV=production` at runtime.
- `MONGO_URI` and `JWT_SECRET` are stored as sensitive Vercel variables. They are not in Git or in the ZIP archive.
- `api/index.js` accepts `MONGO_URI` or `MONGODB_URI` (the name used by some Atlas integrations).
- For a preview deployment with its own URL, `VERCEL_URL` lets the same-origin CORS check pass automatically.
- Do not set `COOKIE_SAMESITE=none` for this single-origin setup.

## 4. MongoDB Atlas setup

1. Create a free Atlas cluster (Free / M0 tier).
2. In **Database Access**, create a database user with read/write access. A dedicated user for the `taskflow` database is recommended.
3. In **Security → Network Access**, add `0.0.0.0/0` and wait until its status is **Active**. Vercel function addresses are not fixed, so Atlas must allow the function to connect. For a stricter production setup, move to a platform with static egress or private networking.
4. In **Connect → Drivers → Node.js**, copy the connection string.
5. Replace `<password>` with the user's password and URL-encode special characters.
6. Add `/taskflow` before the `?` if the database name is missing. Example:

```text
mongodb+srv://taskflow_user:PASSWORD@cluster0.xxxxx.mongodb.net/taskflow?retryWrites=true&w=majority&appName=TaskFlow
```

Atlas is a replica set, so deleting a project uses the transaction path in `projectController.js`.

### Common connection errors

| Symptom | Cause | Fix |
| --- | --- | --- |
| `tlsv1 alert internal error` / `SSL alert number 80` / `ReplicaSetNoPrimary` on a free cluster | Atlas rejected the client IP during the TLS handshake | Add `0.0.0.0/0` in Network Access and wait for **Active** |
| `Authentication failed` | Wrong password, placeholder text left in the URI, or special characters not URL-encoded | Reset the database user password and update `MONGO_URI` |
| `/api/health` returns `503` with `database: disconnected` | Vercel cannot reach Atlas or the env var is missing | Check the Vercel runtime logs and the connection string |
| Login works but requests fail with CSRF/CORS errors | Wrong origin settings or a cross-site split deployment | Keep the single Vercel origin and `COOKIE_SAMESITE=lax` |

## 5. First deployment and redeploys

From the repository root:

```bash
npm install -g vercel
vercel login
vercel link --yes --project taskflow-mern-project-management
vercel env add MONGO_URI production
vercel env add JWT_SECRET production
vercel env add JWT_EXPIRES_IN production
vercel env add COOKIE_SAMESITE production
vercel deploy --prod
```

The current deployment is linked in `.vercel/` (ignored by Git) and can be redeployed with:

```bash
npx vercel --prod
```

The source repository is public at **https://github.com/RohitKhobare/TaskFlow_mern_project_management**. Connect it to the existing Vercel project in the Vercel dashboard to enable automatic deployments. Keep secrets only in Vercel environment variables.

### Updating the database URI

```bash
node --input-type=module -e 'process.stdout.write(process.env.MONGO_URI)' | npx vercel env add MONGO_URI production --force --sensitive
npx vercel deploy --prod
```

## 6. Post-deployment verification

Completed on 18 December 2026 against the live deployment:

- [x] `GET /api/health` returns `200` with `"database": "connected"`.
- [x] CSRF cookie is issued; unsafe requests without the header are rejected with `403`.
- [x] Register and login create an HTTP-only `taskflow_token` cookie; the session survives a reload.
- [x] Project and task creation work against Atlas.
- [x] Dashboard totals and project progress reflect the created records.
- [x] Search, filter, sort and pagination work.
- [x] Quick task status update sets `Completed` and `completedAt`.
- [x] Deleting a project removes its tasks.
- [x] Logout clears the session and protected routes return `401`.
- [x] Browser check on the live URL: login, dashboard, project creation and reload persistence.
- [x] Test account and test project removed after verification.

Repeat these checks after any redeploy.

## 7. Operations and limits

- **Logs:** Vercel Dashboard → Project → Logs, or `npx vercel logs`.
- **Health:** `curl https://taskflow-mern-project-management.vercel.app/api/health`
- **Rollback:** promote a previous deployment in the Vercel Dashboard.
- **Rotate JWT secret:** update `JWT_SECRET` and redeploy. All sessions become invalid and users must log in again.
- **Rotate Atlas password:** change it in Atlas, update `MONGO_URI` in Vercel, and redeploy.
- **Free-tier limits:** Vercel Hobby functions have execution and invocation limits; Atlas free clusters have 512 MB storage. Rate-limit counters are in memory per function instance and are not shared across instances or serverless cold starts.
- **No local file persistence:** do not use the function filesystem for uploads or data. All app data lives in MongoDB Atlas.
