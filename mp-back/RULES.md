# Backend specification

The API serves Make Program. This file owns the HTTP contract, authorization rules and persistence schemas. See the [frontend specification](../mp-front/RULES.md) for navigation and the [project rules](../RULES.md) for the shared baseline.

The README describes the current prototype's architecture and runnable commands alongside the planned base. [Backend README](Readme.md)

## Application and local setup

- Use Node 24, JavaScript ESM and Express 5. Keep `src/server.js` as the listening entry point and `src/app.js` importable by Supertest. Split routers, controllers, services, middleware and models by responsibility.
- The target local API origin is `http://localhost:3000`. Public Google sign-in uses `/auth/google` at the API origin. Mount the application resources under `/api/v1`.
- Provide a backend `.env.example` and document configuration and startup in the backend README when implementing the base. Use `PORT` (default `3000`), `CORS_ORIGINS` (allow `http://localhost:5173` in local development), `DATABASE_URL` (PostgreSQL), `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `JWT_SECRET` and `JWT_EXPIRES_IN`. Keep secrets in backend configuration and fail startup clearly when required configuration or database connections are unavailable.
- Provide `npm ci`, `npm run dev`, `npm start` and `npm test` as the documented workflow. Include commands for SQL migrations and development seed data. Seed at least two scout groups with cycles and schedules, plus a leader and educator accounts for approval scenarios. Use development data and configurable Google identities for manual sign-in.

## Identity and permissions

| Role | Identity and permissions |
| --- | --- |
| `ADMIN` | Provisioned internally. Registers official Scout Groups and their corporate accounts, assigns group leaders and is the only role that may change an official group number. The base uses internal provisioning and has no browser admin sign-in or implicit access to planning data. |
| `GROUP_LEADER` | Assigned by an administrator. An approved leader can manage applications and planning permissions for their own group, and can create cycles, delete cycles and edit schedules within that group. |
| `EDUCATOR` | Self-registers with Google and requests a registered group during onboarding. An approved educator can read their group's planning data. Creating a cycle requires a group-level write grant. Editing a schedule requires a write grant for its cycle. Deleting a cycle requires being its creator and still being an approved member of its group. |

New Google educators have `PENDING_APPROVAL` and no group. A successful onboarding request links the educator to a registered group and keeps `PENDING_APPROVAL`. A leader of that group may move an application to `APPROVED` or `REJECTED`. Only `APPROVED` grants planning access. A repeat of the same onboarding submission or decision returns the current result. A conflicting submission or decision returns `409`. Reapplication after rejection requires a separate product decision.

On Google sign-in, verify the Google ID token from the credential response against the configured client ID using the official library. Identify existing Google users by the verified subject. Browser sign-in serves educators and group leaders. Return an application access token and the session profile. Resolve the current role, status and group from SQL when authenticating an API request so approvals and membership changes take effect for existing sessions.

For cycles and schedules, chain `requireAuth`, `requireStatus` and group isolation. Require a verified bearer token, an explicitly approved group member and a matching `scoutGroupNumber`. Check the parent cycle as well as the schedule. Scope reads and writes at the data layer. Derive ownership and group from the authenticated context. Enforce write permissions on the API even when the UI hides its controls. For the base, start with leader writes and educator reads. Explicit educator write grants retain the scope described above and can be added when grant storage and management are specified.

## HTTP contract

Use JSON for request and response bodies. Success responses contain the resource or array directly, except sign-in, which returns `{ token, user }`, and cycle deletion, which returns no body. List queries with no matching items return `200` and `[]`.

| Method and path | Input | Success and authorization |
| --- | --- | --- |
| `POST /auth/google` | `{ credential }` | `200` with `{ token, user }`. Public endpoint for Google sign-in. |
| `GET /api/v1/users/me` | Bearer token | `200` with the current `SessionUser`, including during onboarding, approval or rejection. |
| `PUT /api/v1/users/onboarding` | `{ scoutGroupNumber }` | `200` with the updated `SessionUser`. Educator requesting an existing group. |
| `GET /api/v1/users/pending` | Bearer token | `200` with `SessionUser[]` for pending applicants assigned to the approved leader's group. |
| `PATCH /api/v1/users/:id/approve` | Applicant ID | `200` with the updated `SessionUser`. Approved leader of the applicant's group. |
| `PATCH /api/v1/users/:id/reject` | Applicant ID | `200` with the updated `SessionUser`. Approved leader of the applicant's group. |
| `GET /api/v1/cycles` | Bearer token | `200` with `Cycle[]` in the approved user's group. |
| `POST /api/v1/cycles` | `{ cycleName, branchName, startDate, endDate }` | `201` with the new `Cycle`. Approved leader or approved educator with a group-level write grant. The API assigns `ACTIVE`, the group and the creator. |
| `DELETE /api/v1/cycles/:id` | Cycle ID | `204` for an approved leader or the cycle creator in the same group. Return `409` while the cycle has schedules, pending a product decision on deletion with dependents. |
| `GET /api/v1/schedules?cycleId=:cycleId` | Required parent cycle ID | `200` with `ScheduleSummary[]` for an approved user in the same group. |
| `GET /api/v1/schedules/:id` | Schedule ID | `200` with `ScheduleDetail` for an approved user in the same group. |
| `PUT /api/v1/schedules/:id` | `{ date, dayGoals, activities }` | `200` with the updated `ScheduleDetail`. Approved leader or educator with a cycle-level write grant. Replaces the editable fields in an existing schedule and preserves its identity and ownership. |

Handle invalid payloads, unknown fields in writes and malformed IDs with `400`. Use `401` for invalid or missing credentials, `403` for a valid session denied by approval, role, grant or group checks, `404` for a missing resource or an unregistered group number, and `409` for the state conflicts above. Return a consistent `{ code, message }` JSON error and omit internal details. Configure appropriate payload limits, CORS, Helmet and rate limits. Use a final Express error handler and forward errors from code that Express cannot catch automatically.

## API fields and validation

| Shape | Fields |
| --- | --- |
| `SessionUser` | `id` (SQL UUID string), `email`, `fullName`, `avatar` (URL string or `null`), `role`, `status`, `scoutGroupNumber` (integer or `null`). |
| `Cycle` | `id` (MongoDB ObjectId serialized as a string), `cycleName`, `branchName`, `startDate`, `endDate`, `status`. The base creates cycles with status `ACTIVE`. |
| `ScheduleSummary` | `id` and `cycleId` (MongoDB ObjectIds serialized as strings), `date`, `activityCount` (non-negative integer). |
| `ScheduleDetail` | `id`, `cycleId`, `date`, `dayGoals` (array of strings), `activities` (array of `Activity`), `canWrite` (boolean computed for the requesting user). |
| `Activity` | `id`, `startTime`, `endTime`, `title`, `responsible`, `objectives`, `location`, `materials`, `development`, `closure`, `resources`, `summary`. All fields are strings. IDs are stable and unique within the schedule. |

- Use `YYYY-MM-DD` for calendar dates and `HH:MM` for activity times. A cycle's `endDate` must be on or after its `startDate`. An activity has a nonblank title and an end time after its start time within the same day. Descriptive activity fields can be empty strings.
- Require a positive integer `scoutGroupNumber`. Require nonblank `cycleName` and `branchName`. `dayGoals` and `activities` can be empty arrays. A submitted goal is a nonblank string.
- Serialize resource `_id` as `id` at the HTTP boundary. Generate resource IDs and ownership server-side. Accept client-generated stable activity IDs so editing and retrying a save do not duplicate activities.

## Persistence

Use PostgreSQL for identity and RBAC and MongoDB for planning. Migrations establish SQL keys and constraints. SQL is authoritative for roles, status and group membership.

| SQL table | Fields |
| --- | --- |
| `Users` | `id` UUID primary key, `google_id` unique nullable string for internally provisioned accounts, `email` unique string, `full_name`, `avatar_url` nullable, `role` in `ADMIN`, `GROUP_LEADER`, `EDUCATOR`, `status` in `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `scout_group_id` nullable foreign key and `created_at`. |
| `ScoutGroups` | `id` UUID primary key, `group_number` positive unique integer, `group_name`, `official_email` for the group's corporate account and `created_at`. |

| MongoDB collection | Fields |
| --- | --- |
| `cycles` | `_id` ObjectId, `scoutGroupNumber` integer, `createdByUserId` SQL UUID string for creator authorization, `branchName`, `cycleName`, `startDate`, `endDate`, `status`, `createdAt`. |
| `schedules` | `_id` ObjectId, `cycleId` ObjectId, `scoutGroupNumber` integer, `date`, `dayGoals`, embedded `activities`, `createdAt`. |

Persist program dates consistently with the calendar-date contract and store `createdAt` as a timestamp. Validate that each schedule and its parent cycle share a group. In MongoDB store only the identifiers needed for scoping, parent lookup and ownership. Resolve the current user in SQL and query MongoDB with that authorization context, without cross-database joins or replicated user profiles. A future official group-number rename must update both document collections and preserve isolation. Define and test the coordinated migration before exposing the rename.

## Verification and remaining product decisions

- Use Jest and Supertest for route behavior. Test sign-in and onboarding boundaries, role and approval checks, cross-group isolation, cycle deletion conflicts, a scoped schedule read and the full `PUT` round trip. Include empty lists and malformed payloads. Keep fixtures small and use test doubles for external services when appropriate.
- Development fixtures provide existing schedules to exercise the private list and editor. The public sandbox stays independent of persisted schedules.
- Additional specifications are needed for persistent schedule creation, educator write-grant storage and management, editable profile fields, admin operations beyond internal provisioning, and reapplication after rejection. An educator's future profile editor can update their own permitted fields. Group association remains subject to the onboarding and group management rules. The starter project and the read and edit flow for seeded schedules can proceed with the contract above.
