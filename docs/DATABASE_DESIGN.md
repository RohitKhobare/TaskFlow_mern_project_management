# TaskFlow Database Design

TaskFlow uses MongoDB with Mongoose. There are three collections: `users`, `projects` and `tasks`.

## 1. Relationship diagram

```text
┌──────────────┐          owns (1:N)          ┌──────────────┐
│    users     │─────────────────────────────▶│   projects   │
│              │                              │              │
│ _id          │                              │ _id          │
│ name         │                              │ name         │
│ email        │                              │ owner ───────┼──▶ users._id
│ password     │                              │ status       │
└──────┬───────┘                              │ startDate    │
       │                                      │ dueDate      │
       │ owns (1:N)                           └──────┬───────┘
       │                                             │ contains (1:N)
       ▼                                             ▼
┌──────────────────────────────────────────────────────────────┐
│                           tasks                              │
│ _id · title · description · priority · status                │
│ project ──▶ projects._id     owner ──▶ users._id             │
│ assignedTo ──▶ users._id (optional)                          │
│ startDate · dueDate · completedAt · timestamps               │
└──────────────────────────────────────────────────────────────┘
```

- A **user** owns many projects and many tasks.
- A **project** belongs to one user and contains many tasks.
- A **task** belongs to one project and one owner. `assignedTo` is optional and, in this single-owner workspace, may only reference the owner.

Mongoose stores references as `ObjectId` values. The API populates only the fields needed by the UI (`project.name`, `project.status`, `assignedTo.name`, `assignedTo.email`).

## 2. `users` collection

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | Primary key |
| `name` | String | yes | Trimmed, 2–60 characters |
| `email` | String | yes | Unique, lowercase, trimmed, valid email pattern, max 254 characters |
| `password` | String | yes | bcrypt hash; `select: false` |
| `createdAt` | Date | auto | Mongoose timestamp |
| `updatedAt` | Date | auto | Mongoose timestamp |

### Example document

```json
{
  "_id": { "$oid": "64b7f3eb024b780dfb1250fd" },
  "name": "Rohit Khobare",
  "email": "rohit@example.com",
  "password": "$2a$12$...bcrypt hash...",
  "createdAt": { "$date": "2026-12-18T08:00:00.000Z" },
  "updatedAt": { "$date": "2026-12-18T08:00:00.000Z" }
}
```

### Protection

- `password` has `select: false`, so normal queries do not return it.
- The schema `toJSON` transform deletes `password` and `__v`.
- Login explicitly selects `+password` for comparison, then clears it before serialising.
- The unique email index is the final guard against two simultaneous registrations with the same email; the controller also checks first for a friendly `409` message.

## 3. `projects` collection

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | Primary key |
| `name` | String | yes | Trimmed, 2–100 characters |
| `description` | String | no | Trimmed, default `""`, max 2000 characters |
| `owner` | ObjectId → `users` | yes | Indexed |
| `status` | String | yes | Enum: `Planning`, `In Progress`, `Completed`, `On Hold`; default `Planning` |
| `startDate` | Date | yes | Defaults to now |
| `dueDate` | Date | yes | Must be on or after `startDate` |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

### Validation

A `pre('validate')` hook invalidates `dueDate` when `dueDate < startDate`. This runs on both create and update, so updating only one date is still checked against the stored value.

### Indexes

| Index | Purpose |
| --- | --- |
| `{ owner: 1, updatedAt: -1 }` | Recent projects for a user |
| `{ owner: 1, status: 1 }` | Status-filtered project lists |
| `{ owner: 1, dueDate: 1 }` | Deadline sorting and dashboard ordering |
| `owner` (field index) | Ownership lookups |

### Example document

```json
{
  "_id": { "$oid": "64b7f448024b780dfb125118" },
  "name": "Website Redesign",
  "description": "Rebuild the marketing website.",
  "owner": { "$oid": "64b7f3eb024b780dfb1250fd" },
  "status": "In Progress",
  "startDate": { "$date": "2026-12-01T00:00:00.000Z" },
  "dueDate": { "$date": "2026-12-28T23:59:59.999Z" },
  "createdAt": { "$date": "2026-12-18T08:10:00.000Z" },
  "updatedAt": { "$date": "2026-12-18T08:10:00.000Z" }
}
```

Task counts and progress are **not stored** on the project. They are calculated from the `tasks` collection so they cannot become stale.

## 4. `tasks` collection

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | Primary key |
| `title` | String | yes | Trimmed, 2–150 characters |
| `description` | String | no | Trimmed, default `""`, max 2000 characters |
| `project` | ObjectId → `projects` | yes | Indexed |
| `owner` | ObjectId → `users` | yes | Indexed |
| `assignedTo` | ObjectId → `users` | no | Default `null`; must be the owner in this version |
| `priority` | String | yes | Enum: `Low`, `Medium`, `High`, `Critical`; default `Medium` |
| `status` | String | yes | Enum: `To Do`, `In Progress`, `Review`, `Completed`; default `To Do` |
| `startDate` | Date | yes | Defaults to now |
| `dueDate` | Date | yes | Must be on or after `startDate` |
| `completedAt` | Date | no | Default `null`; managed by the controller |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

### Validation

- Enum values are enforced by Mongoose.
- A `pre('validate')` hook checks `dueDate >= startDate`.
- The controller checks project ownership before create or project change.
- The controller rejects an `assignedTo` value that is not the owner.

### `completedAt` lifecycle

| Change | Result |
| --- | --- |
| Create with `status: "Completed"` | `completedAt = now` |
| Update from another status to `Completed` | `completedAt = now` |
| Update while already `Completed` | Keep existing `completedAt`; set now only if missing |
| Update from `Completed` to any other status | `completedAt = null` |

This field powers the weekly productivity chart and the "recently completed" list.

### Indexes

| Index | Purpose |
| --- | --- |
| `{ owner: 1, status: 1 }` | Status filters and dashboard counts |
| `{ owner: 1, dueDate: 1 }` | Deadline filters, upcoming/overdue lists |
| `{ owner: 1, updatedAt: -1 }` | Recent task activity |
| `{ owner: 1, completedAt: -1 }` | Recently completed tasks and weekly productivity |
| `{ project: 1, status: 1 }` | Tasks within a project |
| `project` (field index) | Project lookups |
| `owner` (field index) | Ownership lookups |

### Example document

```json
{
  "_id": { "$oid": "64b7f872024b780dfb12524f" },
  "title": "Design homepage hero",
  "description": "Create a bold hero section with a clear call to action.",
  "project": { "$oid": "64b7f448024b780dfb125118" },
  "owner": { "$oid": "64b7f3eb024b780dfb1250fd" },
  "assignedTo": { "$oid": "64b7f3eb024b780dfb1250fd" },
  "priority": "High",
  "status": "Completed",
  "startDate": { "$date": "2026-12-01T00:00:00.000Z" },
  "dueDate": { "$date": "2026-12-10T23:59:59.999Z" },
  "completedAt": { "$date": "2026-12-18T08:30:00.000Z" },
  "createdAt": { "$date": "2026-12-18T08:20:00.000Z" },
  "updatedAt": { "$date": "2026-12-18T08:30:00.000Z" }
}
```

## 5. Ownership enforcement

Every private query includes the authenticated user's id:

```js
Project.find({ owner: req.user._id, ...filters });
Project.findOne({ _id: req.params.id, owner: req.user._id });
Task.findOne({ _id: req.params.id, owner: req.user._id });
Task.aggregate([{ $match: { owner: toObjectId(req.user._id), ... } }, ...]);
```

When creating or moving a task, the controller calls:

```js
Project.exists({ _id: projectId, owner: req.user._id });
```

If the project is missing or belongs to another user, the API returns `404`. This prevents both unauthorized access and record enumeration.

## 6. Project deletion and referential integrity

MongoDB does not enforce foreign keys, so the application handles the project → task relationship explicitly.

### On Atlas / replica sets

`removeProjectAndTasks` starts a Mongoose session and uses `withTransaction`:

1. `Task.deleteMany({ project, owner })`
2. `Project.findOneAndDelete({ _id: project, owner })`

Both succeed or both roll back.

### On standalone MongoDB

Transactions are not supported. The controller detects the unsupported-transaction error and falls back to:

1. `Task.deleteMany({ project, owner })`
2. `Project.findOneAndDelete({ _id: project, owner })`

Deleting tasks first avoids orphaned tasks. The fallback is not atomic; if the second delete fails, the project remains without tasks. The API reports `usedTransaction: false` in that case.

### Other integrity notes

- A task cannot reference a project the owner does not own.
- A task cannot be moved to a foreign project.
- `assignedTo` is validated against the owner.
- Deleting a user is not exposed in the API. If it is added later, a cleanup job or transaction should remove the user's projects and tasks.

## 7. Query patterns

### Project statistics without N+1 queries

`addProjectStats` runs one aggregation for all projects on the page:

```js
Task.aggregate([
  { $match: { owner, project: { $in: projectIds } } },
  {
    $group: {
      _id: '$project',
      taskCount: { $sum: 1 },
      completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
    },
  },
]);
```

The controller maps the grouped rows back to each project and calculates `progress`.

### Task list aggregation

The task list pipeline:

1. Matches owner and filters.
2. Adds `priorityWeight` (`Critical: 4`, `High: 3`, `Medium: 2`, `Low: 1`).
3. Sorts by the selected option.
4. Uses `$facet` to return paged items and a total count.
5. Looks up `projects` and `users`, unwinds them with `preserveNullAndEmptyArrays`, and projects only safe fields.

`password` is never included in the task projection. The lookup for `users` only projects `_id`, `name` and `email`.

### Dashboard

The dashboard loads the user's projects and tasks and calculates counts, progress and weekly productivity in JavaScript. This is simple to read and fast for a personal workspace. For very large accounts, the calculations can be moved into MongoDB aggregations.

## 8. Data growth and scaling notes

- List endpoints are paginated and capped at 50 items per page.
- Project stats use one grouped aggregation per page.
- Regex search is escaped and case-insensitive. For large datasets, add a text index or Atlas Search instead of leading-wildcard regex queries.
- Dashboard loads all of a user's tasks to compute weekly productivity. For tens of thousands of tasks, replace it with date-bounded aggregations.
- Indexes cover the main access patterns: owner + status, owner + due date, owner + updatedAt, owner + completedAt and project + status.
- No sensitive data is stored in logs. Connection strings and JWT secrets live only in environment variables.
