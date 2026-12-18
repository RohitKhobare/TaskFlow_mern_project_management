# TaskFlow API Documentation

Base URL (local): `http://localhost:5000/api`  
Content type: `application/json`  
Authentication: `taskflow_token` HTTP-only cookie, or `Authorization: Bearer <token>` for API clients.  
CSRF: all `POST`, `PUT`, `PATCH` and `DELETE` requests require the `taskflow_csrf` cookie and a matching `X-CSRF-Token` header.

## 1. Conventions

### Success response

```json
{
  "success": true,
  "message": "Optional human-readable message.",
  "data": {}
}
```

List endpoints also return:

```json
{
  "success": true,
  "data": [],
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

### Error response

```json
{
  "success": false,
  "message": "Validation failed. Please check the highlighted fields.",
  "errors": [
    { "field": "email", "message": "Please provide a valid email address." }
  ]
}
```

`errors` is present for validation failures and some schema errors. Unexpected `500` errors never expose stack traces or database details in production.

### Status codes

| Code | Meaning |
| --- | --- |
| `200` | Success |
| `201` | Resource created |
| `400` | Invalid id, malformed request, current password incorrect, new password same as current |
| `401` | Not authenticated, invalid/expired token, invalid login credentials |
| `403` | CSRF check failed, origin blocked by CORS |
| `404` | Resource not found or not owned by the user |
| `409` | Duplicate email |
| `413` | Request body too large |
| `422` | Validation failed |
| `429` | Rate limit exceeded |
| `500` | Unexpected server error |

### CSRF flow

1. `GET /api/auth/csrf` sets the `taskflow_csrf` cookie and returns the token:

```json
{ "success": true, "data": { "csrfToken": "<64 hex characters>" } }
```

2. Send the same value in `X-CSRF-Token` on every unsafe request.
3. The browser client does this automatically. In Postman, call `/api/auth/csrf` first, then copy the returned token into the `X-CSRF-Token` header. Postman stores the cookies automatically.

### Using Postman with Bearer tokens

1. Call `GET /api/auth/csrf`, copy `data.csrfToken`.
2. Call `POST /api/auth/login` with the `X-CSRF-Token` header and credentials.
3. Copy the `taskflow_token` cookie value from Postman's cookie jar.
4. For later requests, send `Authorization: Bearer <taskflow_token>` and keep sending `X-CSRF-Token` for unsafe methods.

---

## 2. Health

### `GET /api/health`

Public. Returns `200` when MongoDB is connected, otherwise `503`.

```json
{
  "success": true,
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-12-18T08:46:59.860Z"
}
```

---

## 3. Authentication

### `GET /api/auth/csrf`

Public. Issues a CSRF cookie if needed and returns the token.

**Response `200`**

```json
{ "success": true, "data": { "csrfToken": "a1b2c3..." } }
```

---

### `POST /api/auth/register`

Public, CSRF required, rate limited.

**Request**

```json
{
  "name": "Rohit Khobare",
  "email": "rohit@example.com",
  "password": "Password123"
}
```

Rules: name 2–60 characters; valid email, normalised to lowercase; password 8–72 characters with at least one letter and one number.

**Response `201`** — sets `taskflow_token` cookie.

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "64b7f8f8f8f8f8f8f8f8f8f8",
      "name": "Rohit Khobare",
      "email": "rohit@example.com",
      "createdAt": "2026-12-18T08:00:00.000Z",
      "updatedAt": "2026-12-18T08:00:00.000Z"
    }
  }
}
```

**Errors:** `409` duplicate email; `422` validation; `403` CSRF; `429` rate limit.

---

### `POST /api/auth/login`

Public, CSRF required, rate limited.

**Request**

```json
{ "email": "rohit@example.com", "password": "Password123" }
```

**Response `200`** — sets `taskflow_token` cookie and returns the user without the password.

**Errors:** `401` `"Invalid email or password."`; `422` validation; `403` CSRF.

---

### `POST /api/auth/logout`

Public, CSRF required. Clears the authentication cookie.

**Response `200`**

```json
{ "success": true, "message": "Logged out successfully." }
```

---

### `GET /api/auth/me`

Private. Returns the authenticated user.

**Response `200`**

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "64b7f8f8f8f8f8f8f8f8f8f8",
      "name": "Rohit Khobare",
      "email": "rohit@example.com",
      "createdAt": "2026-12-18T08:00:00.000Z",
      "updatedAt": "2026-12-18T08:00:00.000Z"
    }
  }
}
```

**Errors:** `401` missing/invalid/expired token or deleted account.

---

### `PUT /api/auth/profile`

Private, CSRF required. Updates name and/or email.

**Request (any combination)**

```json
{ "name": "Rohit M. Khobare", "email": "rohit.new@example.com" }
```

**Response `200`**

```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "data": { "user": { "_id": "...", "name": "Rohit M. Khobare", "email": "rohit.new@example.com" } }
}
```

**Errors:** `422` no fields or invalid values; `409` email already used by another account.

---

### `PUT /api/auth/change-password`

Private, CSRF required, rate limited.

**Request**

```json
{
  "currentPassword": "Password123",
  "newPassword": "NewPassword456",
  "confirmPassword": "NewPassword456"
}
```

**Response `200`**

```json
{ "success": true, "message": "Password changed successfully." }
```

The current browser receives a refreshed auth cookie. Other existing sessions remain valid until their JWT expires (see README limitations).

**Errors:** `400` current password incorrect or new password same as current; `422` validation/mismatch.

---

## 4. Projects

All project endpoints are private. Unsafe methods require CSRF.

### Project object

```json
{
  "_id": "64b7f8f8f8f8f8f8f8f8f8f8",
  "name": "Website Redesign",
  "description": "Rebuild the marketing website.",
  "owner": "64b7f8f8f8f8f8f8f8f8f8f8",
  "status": "In Progress",
  "startDate": "2026-12-01T00:00:00.000Z",
  "dueDate": "2026-12-28T23:59:59.999Z",
  "createdAt": "2026-12-18T08:00:00.000Z",
  "updatedAt": "2026-12-18T08:00:00.000Z",
  "taskCount": 5,
  "completedTasks": 1,
  "progress": 20
}
```

`taskCount`, `completedTasks` and `progress` are calculated from the user's tasks. `progress` is `round(completedTasks / taskCount * 100)` or `0` when there are no tasks.

### `POST /api/projects`

**Request**

```json
{
  "name": "Website Redesign",
  "description": "Rebuild the marketing website.",
  "status": "In Progress",
  "startDate": "2026-12-01",
  "dueDate": "2026-12-28"
}
```

- `name`: required, 2–100 characters.
- `description`: optional, max 2000 characters.
- `status`: optional; `Planning` (default), `In Progress`, `Completed`, `On Hold`.
- `startDate`: optional ISO date; defaults to now.
- `dueDate`: required ISO date; must be on or after `startDate`.

**Response `201`** — project object with zeroed stats.

**Errors:** `422` validation or due date before start date.

---

### `GET /api/projects`

Query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `search` | Text, max 100 chars; case-insensitive match on project name | — |
| `status` | `Planning`, `In Progress`, `Completed`, `On Hold` | all |
| `sort` | `newest`, `oldest`, `name_asc`, `deadline` | `newest` |
| `page` | Integer ≥ 1 | `1` |
| `limit` | Integer 1–50 | `9` |

**Response `200`** — array of project objects with stats plus `pagination`.

---

### `GET /api/projects/:id`

**Response `200`** — one owned project with stats.  
**Errors:** `400` invalid id; `404` not found or not owned.

---

### `PUT /api/projects/:id`

Accepts any subset of `name`, `description`, `status`, `startDate`, `dueDate`. The merged document is validated, so changing only `dueDate` to a date before the existing `startDate` returns `422`.

**Response `200`** — updated project with stats.

---

### `DELETE /api/projects/:id`

Deletes the project and all its tasks.

**Response `200`**

```json
{
  "success": true,
  "message": "Project and its tasks were deleted.",
  "data": {
    "deletedProjectId": "64b7f8f8f8f8f8f8f8f8f8f8",
    "deletedTasks": 5,
    "usedTransaction": true
  }
}
```

`usedTransaction` is `true` on replica sets/Atlas and `false` when the standalone fallback was used.

---

## 5. Tasks

All task endpoints are private. Unsafe methods require CSRF.

### Task object

```json
{
  "_id": "64b7f8f8f8f8f8f8f8f8f8f9",
  "title": "Design homepage hero",
  "description": "Create a bold hero section.",
  "project": { "_id": "64b7f8f8f8f8f8f8f8f8f8f8", "name": "Website Redesign", "status": "In Progress" },
  "owner": "64b7f8f8f8f8f8f8f8f8f8f8",
  "assignedTo": { "_id": "64b7f8f8f8f8f8f8f8f8f8f8", "name": "Rohit Khobare", "email": "rohit@example.com" },
  "priority": "High",
  "status": "Completed",
  "startDate": "2026-12-01T00:00:00.000Z",
  "dueDate": "2026-12-10T23:59:59.999Z",
  "completedAt": "2026-12-18T08:30:00.000Z",
  "createdAt": "2026-12-18T08:00:00.000Z",
  "updatedAt": "2026-12-18T08:30:00.000Z"
}
```

`assignedTo` is `null` when unassigned. `completedAt` is `null` unless the status is `Completed`.

### `POST /api/tasks`

**Request**

```json
{
  "title": "Design homepage hero",
  "description": "Create a bold hero section.",
  "project": "64b7f8f8f8f8f8f8f8f8f8f8",
  "assignedTo": "64b7f8f8f8f8f8f8f8f8f8f8",
  "priority": "High",
  "status": "To Do",
  "startDate": "2026-12-01",
  "dueDate": "2026-12-10"
}
```

- `title`: required, 2–150 characters.
- `description`: optional, max 2000 characters.
- `project`: required valid project id owned by the user.
- `assignedTo`: optional; must be the owner's id or `null`/omitted.
- `priority`: `Low`, `Medium` (default), `High`, `Critical`.
- `status`: `To Do` (default), `In Progress`, `Review`, `Completed`.
- `startDate`: optional ISO date; defaults to now.
- `dueDate`: required ISO date; must be on or after `startDate`.

**Response `201`** — populated task object. Creating with status `Completed` sets `completedAt`.

**Errors:** `404` project not owned/missing; `400` assignee is another user; `422` validation.

---

### `GET /api/tasks`

Query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `search` | Text, max 100 chars; case-insensitive match on task title | — |
| `status` | `To Do`, `In Progress`, `Review`, `Completed` | all |
| `priority` | `Low`, `Medium`, `High`, `Critical` | all |
| `project` | Valid project id | all |
| `deadline` | `overdue`, `today`, `week`, `upcoming` | all |
| `sort` | `newest`, `oldest`, `due_date_asc`, `due_date_desc`, `priority`, `title` | `newest` |
| `page` | Integer ≥ 1 | `1` |
| `limit` | Integer 1–50 | `8` |

Notes:

- `overdue` excludes completed tasks unless `status=Completed` is explicitly requested.
- `priority` sort orders Critical → High → Medium → Low.
- Results only include tasks owned by the authenticated user.

**Response `200`** — array of populated task objects plus `pagination`.

---

### `GET /api/tasks/:id`

**Response `200`** — populated task.  
**Errors:** `400` invalid id; `404` not found or not owned.

---

### `PUT /api/tasks/:id`

Accepts any subset of the create fields. Rules:

- Changing `project` requires ownership of the new project.
- `assignedTo` can be the owner or `null`; another user returns `400`.
- Moving to `Completed` sets `completedAt` if it was not already set.
- Moving away from `Completed` clears `completedAt`.
- The merged start/due dates are validated.

**Response `200`** — updated populated task.

---

### `DELETE /api/tasks/:id`

**Response `200`**

```json
{
  "success": true,
  "message": "Task deleted successfully.",
  "data": { "deletedTaskId": "64b7f8f8f8f8f8f8f8f8f8f9" }
}
```

---

## 6. Dashboard

Both endpoints are private and scoped to the authenticated user.

### `GET /api/dashboard/stats`

**Response `200`**

```json
{
  "success": true,
  "data": {
    "overview": {
      "totalProjects": 4,
      "activeProjects": 2,
      "totalTasks": 13,
      "completedTasks": 3,
      "inProgressTasks": 3,
      "pendingTasks": 7,
      "todoTasks": 6,
      "reviewTasks": 1,
      "overdueTasks": 2,
      "completionRate": 23
    },
    "tasksByStatus": [
      { "name": "To Do", "value": 6 },
      { "name": "In Progress", "value": 3 },
      { "name": "Review", "value": 1 },
      { "name": "Completed", "value": 3 }
    ],
    "tasksByPriority": [
      { "name": "Low", "value": 2 },
      { "name": "Medium", "value": 4 },
      { "name": "High", "value": 4 },
      { "name": "Critical", "value": 3 }
    ],
    "projectProgress": [
      {
        "_id": "64b7f8f8f8f8f8f8f8f8f8f8",
        "name": "Website Redesign",
        "status": "In Progress",
        "dueDate": "2026-12-28T23:59:59.999Z",
        "taskCount": 5,
        "completedTasks": 1,
        "progress": 20,
        "isOverdue": false
      }
    ],
    "weeklyProductivity": [
      { "date": "2026-12-12", "label": "Sat", "completed": 0, "created": 0 }
    ]
  }
}
```

`weeklyProductivity` always has seven entries, oldest first, ending with today. `pendingTasks = todoTasks + reviewTasks`. `overdueTasks` counts non-completed tasks whose `dueDate` is before now.

---

### `GET /api/dashboard/activity`

**Response `200`**

```json
{
  "success": true,
  "data": {
    "recentTasks": [],
    "recentlyCompleted": [],
    "upcomingDeadlines": [],
    "overdueDeadlines": [],
    "recentProjects": []
  }
}
```

| Field | Order | Limit |
| --- | --- | --- |
| `recentTasks` | `updatedAt` descending | 6 |
| `recentlyCompleted` | `completedAt` descending, then `updatedAt` | 5 |
| `upcomingDeadlines` | pending tasks with `dueDate >= now`, `dueDate` ascending | 5 |
| `overdueDeadlines` | pending tasks with `dueDate < now`, `dueDate` ascending | 5 |
| `recentProjects` | `updatedAt` descending, with task stats | 5 |

---

## 7. Quick cURL examples

```bash
# 1. Get CSRF token and save cookies
curl -s -c cookies.txt http://localhost:5000/api/auth/csrf

# 2. Register (replace CSRF_TOKEN with the token from step 1)
curl -s -b cookies.txt -c cookies.txt \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: CSRF_TOKEN" \
  -d '{"name":"Rohit Khobare","email":"rohit@example.com","password":"Password123"}' \
  http://localhost:5000/api/auth/register

# 3. Create a project
curl -s -b cookies.txt \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: CSRF_TOKEN" \
  -d '{"name":"Website Redesign","status":"In Progress","dueDate":"2026-12-28"}' \
  http://localhost:5000/api/projects

# 4. List tasks with filters
curl -s -b cookies.txt "http://localhost:5000/api/tasks?status=In%20Progress&sort=priority&page=1&limit=8"
```

In the browser, cookies are handled automatically. The `cookies.txt` file is only for local command-line testing and must not be committed.
