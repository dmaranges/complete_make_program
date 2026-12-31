# Backend specification

The API serves Make Program. This file owns the HTTP contract, authorization rules and persistence schemas. See the [frontend specification](../mp-front/RULES.md) for navigation and the [project rules](../RULES.md) for the shared baseline.

The README describes the backend configuration, bootstrap commands and API workflow. [Backend README](Readme.md)

## Application and local setup

- Use Node 24, JavaScript ESM and Express 5. Keep `src/server.js` as the listening entry point and `src/app.js` importable by Supertest. Split routers, controllers, services, middleware and models by responsibility.
- The target local API origin is `http://localhost:3000`. Public Google sign-in uses `/auth/google` at the API origin. Mount the application resources under `/api/v1`.
- Provide a backend `.env.example` and document configuration and startup in the backend README when implementing the base. Use `PORT` (default `3000`), `CORS_ORIGINS` (allow `http://localhost:5173` in local development), `DATABASE_URL` (PostgreSQL), `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `JWT_SECRET` and `JWT_EXPIRES_IN`. Keep secrets in backend configuration and fail startup clearly when required configuration or database connections are unavailable.
- Provide `npm ci`, `npm run dev`, `npm start` and `npm test` as the documented workflow. Include commands for SQL migrations and development seed data. Seed at least two scout groups, with multiple branches in one group, plus planning data, role assignments and pending invitations. Use development data and configurable Google identities for manual sign-in.
- In Docker Compose, initialize each database with its application user, wait for the database services and apply the SQL migration before starting Express. Keep the administrator provisioning command explicit and use the existing package scripts from the backend container. [Shared Docker setup](../README.md#run-the-full-stack-with-docker)

## Identity and permissions

| Role | Scope | Permissions |
| --- | --- | --- |
| Administrator (`ADMIN`) | Application | Registers official Scout Groups, updates their official email and designates group leaders by email address or existing profile for a specific group. The initial administrator is provisioned internally and signs in with Google. |
| Group leader (`GROUP_LEADER`) | Own group | Invites educators and protagonists to a specified branch in the group. Manages those scoped role assignments and can designate an educator of the branch as its branch leader. Reads cycles and programs across the group's branches and posts feedback on their programs. |
| Branch leader (`BRANCH_LEADER`) | Assigned branch | Reads cycles, programs and feedback. Creates, edits or deletes cycles. Creates or deletes entire programs and edits their date, emphasis and day goals. Adds, edits or removes activities. |
| Branch educator (`EDUCATOR`) | Assigned branch | Reads cycles, programs and feedback. Adds, edits or removes activities and edits the program date, emphasis and day goals. |
| Protagonist (`PROTAGONIST`) | Assigned branch | Reads cycles, programs and feedback. |

Google is the sole sign-in method for all five roles. Verify the Google ID token against the configured client ID using the official library. Identify the user by the verified Google subject (`sub`) and return the application access token and session profile. Store application profiles without storing passwords. A Google sign-in establishes identity. Role assignments and their scope come from PostgreSQL.

Each account can have at most one active role assignment at a time. Administrators have application scope, group leaders have one group, and branch roles have one branch in one group. An authorized role change replaces the active assignment. A Google account without an assignment can access its profile, its invitations and the public sandbox.

### Invitations and role changes

Joining as an educator or protagonist requires a group leader invitation. The invitation records the target account, role, group and branch. Deliver it in the application profile after the invitee signs in with Google. The invitee explicitly accepts the invitation before its assignment becomes active. A targeted profile must match the signed-in application user. For an email invitation, match the verified Google email address. Accept an invitation only for its intended account. A repeated acceptance returns the current assignment. A group leader can use the same flow to change an existing member's branch or role to educator or protagonist within that group.

An administrator directly assigns a group leader to the specified group. For an existing profile, apply the assignment immediately. For an email address without a profile, apply the designation at the first Google sign-in that verifies that email. A group leader directly promotes an active educator in their own group to branch leader for the educator's existing branch. Direct designations and promotions take effect once bound to the account, without an invitation acceptance step. Apply any authorized role change as a replacement of the current assignment.

### Group transfers

- An educator or protagonist can accept an invitation to another group. Apply the destination role, group and branch in one transaction, replacing the origin assignment and its access. An administrator retains their administrative assignment when invited.
- A branch leader can transfer under the same invitation flow. The leader of the origin group can fill the vacancy by promoting an educator from that branch. If the branch leader's verified email matches the origin group's official email, return `409 OFFICIAL_GROUP_EMAIL` and keep the invitation pending. An administrator updates the official group email before the invited account retries.
- A group leader can leave their role only when another group leader already has an active assignment in the origin group. That assignment comes from an administrator's designation. Serialize departures from the same group and return `409 GROUP_LEADER_SUCCESSOR_REQUIRED` while the group has no other active leader.
- Apply these restrictions to direct reassignments and pending designations as well as invitations. A blocked operation preserves the current assignment. A blocked designation at sign-in remains pending while the current account can sign in.

### Planning and feedback authorization

Check authentication, active role assignment, group and branch on every protected operation. Authorize on the server and scope reads and writes at the data layer. A group leader's planning access covers the branches of their own group. Branch roles are limited to their assigned branch. For schedules and activities, verify the parent cycle and derive the branch from it. The hierarchy is cycle, program, then activity. Access to a branch and an activity permission apply only within that scope. Creation of a cycle does not grant separate permissions that survive a role or scope change.

Apply the role matrix operation by operation. A group leader can read and post feedback for programs in their group. Branch leaders, educators and protagonists read it only for their own branch. Store feedback separately from the program and activity fields that educators and branch leaders can edit.

#### Program feedback ownership

In the planned program feedback flow, every entry belongs to one program through its `scheduleId`. The program has one feedback thread. Cycles have no feedback of their own.

- Use `GET /api/v1/schedules/:id/comments` to list feedback and `POST /api/v1/schedules/:id/comments` with `{ body }` to add it. Each entry exposes `id`, `scheduleId`, `authorUserId`, `body` and `createdAt`. Authorize both operations through the parent program and its cycle.
- Migrate existing activity comments into their program's thread, preserving the author, text and date. Remove orphaned entries whose program has already been deleted. Use the program ID as the sole association for feedback after the transition.
- Deleting a program also deletes all its feedback. Complete both deletions before returning `204` and support a safe retry if cleanup fails. Apply the existing program scope and deletion permission.

## Scout group hierarchy and profile data

This hierarchy provides the group relationships needed for future district and zone access to planning and feedback.

- Store zones and districts in PostgreSQL with stable IDs. Each district belongs to exactly one zone. Identify its official number with a unique constraint on `(scout_zone_id, district_number)` so the same number can occur in different zones.
- Each scout group belongs to exactly one district. Store a foreign key to the district and derive the zone from that relationship. Keep the official group number unique across the application.
- Store the foundation date as a nullable PostgreSQL `DATE` in `founding_date`. A newly registered group starts with `null`. Serialize the date as `foundingDate` using `YYYY-MM-DD` or `null`. Keep `created_at` as the timestamp of registration in the application.
- Require a district for new groups. Backfill each existing group's district from confirmed information before enforcing `NOT NULL` for the whole table. During that transition, return `null` for a legacy group's district and zone fields while its district is unset. Leave unconfirmed foundation dates unset. [Backfill workflow](Readme.md#scout-group-catalog-and-existing-records)

Group leaders and branch roles can read their assigned group's details. Administrators can read registered groups through the administrative directory. Only the active group leader of the group can set, correct or clear its foundation date. The API resolves the group from the current assignment and validates the role on each write. Administrators select the district during registration and can update the official email of an existing group.

## Optional AI credentials

Gemini API excludes API clients directed toward or likely to be accessed by people under 18. Make Program serves protagonists who may be minors. Keep Gemini API outside this deployment and evaluate an audience-compatible provider or a separate eligible deployment before building integrated generation. [Gemini API age requirements](https://ai.google.dev/gemini-api/terms#age-requirements)

For a future eligible deployment using personal Gemini credentials, associate each optional API key with the authenticated user ID. The key originates in Google AI Studio and uses the quota and billing of its associated project. The existing Google sign-in provides account identity. [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key) · [Gemini API billing](https://ai.google.dev/gemini-api/docs/billing)

Keep stored API keys encrypted server-side and separate from profile responses, application logs and public frontend configuration. Expose only configuration status and allow the credential owner to replace or remove it. Route generation through the server and preserve the application's existing activity permissions. Define prompts and generation behavior when an eligible integration is selected.

## HTTP contract

Use JSON for request and response bodies. Success responses contain the resource or array directly. Sign-in returns `{ token, user }` and `204` responses have an empty body. List queries with no matching items return `200` and `[]`.

| Method and path | Input | Success and authorization |
| --- | --- | --- |
| `POST /auth/google` | `{ credential }` | `200` with `{ token, user }`. Public Google sign-in for all roles. |
| `GET /api/v1/users/me` | Bearer token | `200` with the current `SessionUser` after Google sign-in, including for accounts without an active assignment. |
| `GET /api/v1/users/me/group` | Bearer token | `200` with `ScoutGroupDetails` for the caller's assigned group. Return `403` when there is no group assignment. |
| `PATCH /api/v1/users/me/group/founding-date` | `{ foundingDate }` as a valid calendar date or `null` | `200` with the updated `ScoutGroupDetails`. Require the active `GROUP_LEADER` role for the group derived from the caller's assignment. |
| `GET /api/v1/users/me/branches` | Bearer token | `200` with branch identifiers and names within the caller's assigned scope. |
| `GET /api/v1/users` | Bearer token | `200` with the active branch member profiles of the requesting group leader's group. |
| `GET /api/v1/admin/districts` | Bearer token | `200` with `ScoutDistrict[]` for an administrator. |
| `GET /api/v1/admin/groups` | Bearer token | `200` with `ScoutGroupDetails[]` for an administrator. |
| `POST /api/v1/admin/groups` | `{ scoutGroupNumber, name, officialEmail, districtId, branches }` | `201` with `ScoutGroupDetails` and its registered branches for an administrator. Return `404` for an unknown district. |
| `PATCH /api/v1/admin/groups/:id/official-email` | `{ officialEmail }` | `200` with the updated `ScoutGroupDetails`. Require `ADMIN`. |
| `POST /api/v1/admin/group-leaders` | `{ scoutGroupNumber, email }` or `{ scoutGroupNumber, userId }` | `201` with the direct group-leader designation. Requires an administrator. |
| `POST /api/v1/invitations` | `{ role, branchId, email }` or `{ role, branchId, userId }` | `201` with the pending invitation for the selected branch. Requires a group leader of the branch's group and a target role of `EDUCATOR` or `PROTAGONIST`. |
| `GET /api/v1/users/me/invitations` | Bearer token | `200` with invitations addressed to the authenticated Google profile. |
| `POST /api/v1/users/me/invitations/:id/accept` | Invitation ID | `200` with the current `SessionUser` and its activated role when the invitee accepts. |
| `POST /api/v1/users/:id/branch-leader` | Existing educator's profile ID | `200` with the updated assignment. Requires a group leader of the educator's group. The direct promotion keeps the educator's branch. |
| `GET /api/v1/cycles` | Bearer token | `200` with `Cycle[]` within the caller's authorized planning scope. |
| `POST /api/v1/cycles` | `{ cycleName, branchId, startDate, endDate, cycleObjectives? }` | `201` with the new `Cycle`. Requires a branch leader assignment for `branchId`. The API assigns `ACTIVE`, the group and the creator. |
| `PATCH /api/v1/cycles/:id` | Editable cycle metadata, including optional `cycleObjectives` | `200` with the updated `Cycle` for a leader of the cycle's branch. |
| `GET /api/v1/cycles/:id/objective-usage` | Cycle ID | `200` with `CycleObjectiveUsage[]` within the caller's planning scope. |
| `DELETE /api/v1/cycles/:id` | Cycle ID | `204` for a branch leader of that cycle's branch. Return `409` while the cycle has schedules, pending a product decision on deletion with dependents. |
| `GET /api/v1/schedules?cycleId=:cycleId` | Required parent cycle ID | `200` with `ScheduleSummary[]` within the caller's authorized scope for the cycle. |
| `POST /api/v1/schedules` | `{ cycleId, date, emphasis, dayGoals, links? }` | `201` with the new `ScheduleDetail` for a leader of the parent cycle's branch. |
| `GET /api/v1/schedules/:id` | Schedule ID | `200` with `ScheduleDetail` within the caller's authorized group and branch scope. |
| `PUT /api/v1/schedules/:id` | `{ date, emphasis, dayGoals, links?, activities }` | `200` with the updated `ScheduleDetail` when all changed fields and activity mutations are permitted for the caller's role in that branch. The schedule's identity and parent cycle are preserved. |
| `DELETE /api/v1/schedules/:id` | Schedule ID | `204` for a leader of the parent cycle's branch. |
| `GET /api/v1/schedules/:id/activities/:activityId/comments` | Schedule and activity IDs | Current activity-level route until the program feedback transition. Returns `200` with feedback within the caller's group or branch scope. |
| `POST /api/v1/schedules/:id/activities/:activityId/comments` | `{ body }` | Current activity-level route until the program feedback transition. Returns `201` with the created feedback for a leader of the parent cycle's group. |

Authorize activity changes independently from changes to program metadata. Branch leaders and branch educators may edit the date, emphasis, day goals and links within their assigned branch. Check the permission for every change in a program update before writing any changes.

Handle invalid payloads, unknown fields in writes and malformed IDs with `400`. Use `401` for invalid or missing credentials, `403` for a valid session without the required active role or scope, `404` for a missing resource, and `409` for state conflicts. Return a consistent `{ code, message }` JSON error and omit internal details. Configure appropriate payload limits, CORS, Helmet and rate limits. Use a final Express error handler and forward errors from code that Express cannot catch automatically.

## API fields and validation

| Shape | Fields |
| --- | --- |
| `SessionUser` | `id` (SQL UUID string), `email`, `fullName`, `avatar` (URL string or `null`), `role` (current role or `null`), `scoutGroupNumber` (integer or `null`) and `branchId` (SQL UUID string or `null`). |
| `ScoutDistrict` | `districtId` (SQL UUID string), `districtNumber` (positive integer), `zoneId` (SQL UUID string) and `zoneName` (display label). |
| `ScoutGroupDetails` | `id` (SQL UUID string), `scoutGroupNumber`, `name`, `officialEmail`, `foundingDate` (calendar date or `null`) and the four `ScoutDistrict` fields. Those four fields are `null` for a legacy group awaiting district backfill. |
| `Cycle` | `id` (MongoDB ObjectId serialized as a string), `cycleName`, `branchId` (SQL UUID string), `branchName`, `startDate`, `endDate`, `status` and `cycleObjectives` (array of `CycleObjective`). The base creates cycles with status `ACTIVE`. |
| `CycleObjective` | Stable UUID `id` and nonblank `text`. |
| `CycleObjectiveUsage` | `cycleObjectiveId`, `programCount` and `programs`, each with `id`, `date` and `emphasis`. Includes unused objectives with a count of zero. |
| `ScheduleSummary` | `id` and `cycleId` (MongoDB ObjectIds serialized as strings), `date`, `isOutsideCycleRange` (boolean) and `activityCount` (non-negative integer). |
| `ScheduleDetail` | `id`, `cycleId`, `date`, `isOutsideCycleRange`, `emphasis`, `dayGoals` (plain-text array for existing clients), `dayGoalDetails` (array of `DayGoal`), `links` (array of `ProgramLink`), `activities` (array of `Activity`), and capabilities computed for the requester. Distinguish activity creation, editing, removal, program metadata changes and feedback. |
| `DayGoal` | Nonblank `text` and `cycleObjectiveId` (UUID or `null`). |
| `ProgramLink` | Absolute HTTP or HTTPS `url` of up to 4096 characters without credentials and `type` of `auto` or `image`. |
| `Activity` | `id`, `startTime`, `endTime`, `title`, `responsible`, `objectives`, `location`, `materials`, `development`, `closure`, `resources`, `summary`. All fields are strings. IDs are stable and unique within the schedule. |
| Activity feedback (current) | `id`, `scheduleId`, `activityId`, `authorUserId`, `body` and `createdAt`. The server assigns the author and validates the activity in its schedule. See the [planned program feedback contract](#program-feedback-ownership). |

- Use `YYYY-MM-DD` for calendar dates and `HH:MM` for activity times. A cycle's `endDate` must be on or after its `startDate`. An activity has a nonblank title and an end time after its start time within the same day. Descriptive activity fields can be empty strings.
- Require a positive integer `scoutGroupNumber` when supplied and a registered `branchId` within the caller's authorized scope on writes that target a branch. Require a nonblank `cycleName`. `dayGoals` and `activities` can be empty arrays. Each submitted item in `dayGoals` can be plain text or a `DayGoal` with an optional `cycleObjectiveId`.
- Accept up to 20 links per program. An omitted list defaults to empty on creation and preserves saved links on update. An explicit empty list clears them. Return an empty list for older programs without links. Store only URLs and their type. The browser loads previews during PDF export.
- Serialize resource `_id` as `id` at the HTTP boundary. Generate resource IDs and ownership server-side. Accept client-generated stable activity IDs so editing and retrying a save do not duplicate activities.

### Concurrent activity editing

These requirements describe the planned changes to program saves.

- Give each saved activity a server-generated UTC `updatedAt` and an independent integer `version`. Set the timestamp on creation and increment the version and set a new timestamp when that activity's content changes. For legacy activities, use version `0` and an unknown timestamp until their first update.
- On `PUT /api/v1/schedules/:id`, submit explicit additions, edits and removals rather than inferring them from a full activity list. Include the version the editor loaded for each activity it edits or removes. Send only program metadata fields changed in the draft. A successful save returns the updated program, including the latest saved state of activities outside the submitted changes.
- Compare the requested activity versions with the saved ones before applying the changes. Changes to different activities can be saved independently. If a requested edit or removal targets an activity changed or removed since it was loaded, reject the whole save before applying changes. Return `409 ACTIVITY_CONFLICT` with the conflicting IDs and their latest saved contents, versions and timestamps, or an indication that an activity was removed.

### Cycle objectives and program dates

- Allow a branch leader to add or edit optional `cycleObjectives` when creating or updating a cycle in their branch. Submit new objectives by text and use their server-generated IDs on subsequent edits. Omitting the list on update preserves it, and submitting an empty list clears it. A cycle without objectives has an empty list, including cycles stored before this change.
- A program day goal has its own text and can carry a `cycleObjectiveId` when explicitly added from a suggestion. Validate new references against the parent cycle. Read existing string goals as free-text goals and preserve existing links on legacy text saves when the goals match. Keep the copied goal text and previously saved links when the source objective changes or is removed. Reject new links to a removed objective.
- Derive objective usage from saved programs in the same cycle and group. Count distinct programs and return their IDs, dates and emphasis within the caller's authorized planning scope. A program counts once per objective, even when more than one of its goals references it. Removing the last reference or deleting the program updates usage on the next read.
- Allow valid program dates before the cycle's start or after its end on both creation and update. Calculate `isOutsideCycleRange` from the parent cycle's current dates with both boundaries included. Editing the cycle's range preserves the programs' own dates.

## Persistence

Use PostgreSQL for identity, role assignments and invitations and MongoDB for planning. Migrations establish SQL keys and constraints. SQL is authoritative for access and scope.

| SQL table | Fields |
| --- | --- |
| `Users` | `id` UUID primary key, `google_id` unique string or `null` before binding an internally provisioned account, `email` unique string, `full_name`, `avatar_url` nullable and `created_at`. |
| `ScoutZones` | `id` UUID primary key and `name` for display. |
| `ScoutDistricts` | `id` UUID primary key, required `scout_zone_id` foreign key and positive `district_number`, unique within the zone. |
| `ScoutGroups` | `id` UUID primary key, `group_number` positive unique integer, `group_name`, `official_email` for the group's corporate account, `scout_district_id` foreign key, nullable `founding_date` and `created_at`. |
| `ScoutBranches` | Stable branch `id`, parent `scout_group_id` and display name. |
| Role assignments | Link a user and one of the five roles to its application, group or branch scope. Enforce at most one active assignment per account. An unbound group-leader designation records the intended email until a matching Google profile signs in. |
| Invitations | Store the intended email or profile, issuer, role, group, branch and acceptance state for educator and protagonist invitations. Link acceptance to the authenticated profile and the resulting role assignment. |

| MongoDB collection | Fields |
| --- | --- |
| `cycles` | `_id` ObjectId, `scoutGroupNumber` integer, `branchId` SQL UUID string, `createdByUserId` SQL UUID string for provenance, `branchName`, `cycleName`, `startDate`, `endDate`, `status`, embedded `cycleObjectives` and `createdAt`. |
| `schedules` | `_id` ObjectId, `cycleId` ObjectId, `scoutGroupNumber` integer, `date`, `emphasis`, embedded `dayGoals`, `links` and `activities`, and `createdAt`. Existing day goals can be stored as strings. New saves store goal details. |
| `activityComments` | `_id` ObjectId, `scheduleId` ObjectId, `activityId` string, `authorUserId` SQL UUID string, `body`, `createdAt`. |

Persist program dates consistently with the calendar-date contract and store `createdAt` as a timestamp. Validate that each schedule and its parent cycle share a group, and use the parent's branch for access. In MongoDB store only the identifiers needed for scoping, parent lookup and ownership. Resolve the current role and scope in SQL and query MongoDB with that authorization context, without cross-database joins or replicated user profiles. Any future official group-number rename requires a separate authorization decision and a coordinated migration that preserves isolation in both document collections.

## Verification

- Use Jest and Supertest to verify Google sign-in, invitee identity and acceptance, direct group-leader designation and branch-leader promotion, the one-role constraint, group and branch isolation and authorized planning and feedback operations. Include empty lists, malformed payloads and cycle deletion conflicts. Keep fixtures small and use test doubles for external services when appropriate.
- Development fixtures provide existing schedules to exercise the private list and editor. The public sandbox stays independent of persisted schedules.
- When implementing group details, verify repeated district numbers across zones, globally unique group numbers, valid and null foundation dates, and group-scoped read and write authorization.
