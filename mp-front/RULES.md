# Frontend specification

This file owns navigation, UI behavior and frontend state boundaries. Use the [backend specification](../mp-back/RULES.md) for API routes, fields, permissions and error responses and the [project rules](../RULES.md) for the shared baseline.

The README describes the current prototype's architecture and runnable commands alongside the planned base. [Frontend README](README.md)

## Application and local setup

- Use Node 24, Vite, JavaScript and JSX, React 19, React Router 6, Redux Toolkit 2, Tailwind CSS 4 and Axios. Use `src/main.jsx` to wire providers, `src/App.jsx` for routes, `src/core` for session and API infrastructure and `src/features` for `auth`, `cycles`, `schedules` and `sandbox`.
- For local development, serve Vite at `http://localhost:5173`. In `.env.example`, document `VITE_API_URL=http://localhost:3000/api/v1` and `VITE_GOOGLE_CLIENT_ID`. Use the configured API base for private routes. Send `POST /auth/google` to the API origin, outside `/api/v1`. Use the same Google client ID as the backend. `VITE_*` variables are public browser configuration.
- Document `npm ci`, `npm run dev`, `npm run lint`, `npm run build` and `npm test` when the base is implemented. The public sandbox must work with the frontend running by itself. Configure Express, Google and the databases to exercise private flows end to end.

## Session and navigation

Use `AuthContext` for the active session, including the token and `SessionUser`. The base keeps the session in memory. Reloading requires Google sign-in again. Configure Axios to use the current token. On sign-out or `401`, clear the session and private Redux data. Handle `403` while preserving the session and display the access error on the affected page.

| Route | Access and behavior |
| --- | --- |
| `/` | Redirect according to the current session. Guests go to `/login`, educators without a group go to `/onboarding`, pending or rejected applicants with a group go to `/approval` and approved group members go to `/cycles`. |
| `/login` | Guests use `GoogleLoginButton` to sign in with Google. Submit the returned credential to the backend, store `{ token, user }` and route according to the user's status and group. Users already signed in follow the same destinations as `/`. |
| `/onboarding` | A signed-in educator without a group supplies one field, `scoutGroupNumber`. Submit through the onboarding endpoint, update the session from the response and navigate to `/approval`. Show an error if the group number is unregistered. |
| `/approval` | A signed-in educator with a `PENDING_APPROVAL` or `REJECTED` application sees their current state. A user-triggered status check calls `GET /api/v1/users/me`. Navigate to `/cycles` when approved. |
| `/users/pending` | An approved `GROUP_LEADER` reviews pending educators in their group and can approve or reject them. Refresh the list or remove an applicant after a successful decision. |
| `/cycles` | Approved group members see their cycles. `CyclesGrid` renders `CycleCard` for each cycle with its name, branch, date range and status. Selecting a card navigates to its schedules. |
| `/cycles/:cycleId/schedules` | Approved group members see a grid of summaries for the selected cycle. The cards show the date and activity count and link to the program editor. The export action generates a PDF of the displayed summaries. |
| `/cycles/:cycleId/schedules/:scheduleId` | Approved group members view goals and activities. Verify `ScheduleDetail.cycleId` matches the route before displaying it. Enable editing and Save when `canWrite` is true. Export the program locally. |
| `/schedule` | Public sandbox for all session states. Start with **Add Activity**, then manage and export the local draft in the browser. Opening and using this route makes no backend request or API-backed Redux dispatch. |
| `/members` | Placeholder for the protagonist member summary. It displays a local availability message until the member feature is developed. |

Private guards route guests to `/login`, educators without a group to `/onboarding` and pending or rejected applicants to `/approval`. A leader-only route also checks the role. The API enforces group ownership and permissions. Show distinct loading, empty and error states for requests, including `403` and `404`.

## Global navigation

Use `src/components/NavBar.jsx` on all screens. Keep the header visible at the top and the application title linked to `/`. Use a two-column grid for the main actions on phones and a horizontal layout from the `md:` breakpoint. Mark the active page and use visible focus styles and touch-friendly controls.

| Action | Destination and behavior |
| --- | --- |
| **New Activity** | Opens the local sandbox at `/schedule`, where the user can add an activity to a draft. |
| **Program Cycles** | Opens `/cycles` through the existing route guards. |
| **Member Summary** | Opens the protagonist member summary placeholder at `/members`. |
| **Log In / Profile** | Guests open `/login`. Signed-in users can expand **Profile** to view the active session's name and email and select **Sign Out**. |
| **Language** | Switches between English and Spanish from the control next to **Log In / Profile** in every session state. |

Show all three feature links in every session state. Read session details only from `AuthContext` and leave authorization to the route guards and API. Keep role-specific navigation and access to member data for the user-management work.

Bundle the translations for navigation, sign-in, the sandbox and its PDF in `src/core/i18n/translations.js`. Switch languages without reloading, requesting a translation file or clearing the active draft. Default to English and remember the selection in browser storage when available.

## Schedule detail and editor

Use the canonical `ScheduleDetail` and `Activity` field names from the [API contract](../mp-back/RULES.md#api-fields-and-validation). Render the following sections.

| Area | Behavior |
| --- | --- |
| `GoalsList` | Render `dayGoals` as editable text rows with add and remove controls. A new row starts empty. Omit empty draft goals when preparing the save payload. |
| `ActivitiesTable` | Render a chronological table with start time, end time, title, responsible person and actions. Add an activity with a stable client-generated ID and empty editable fields. An edit action selects an activity by ID. |
| `ActivityDetailForm` | Show the selected activity. Edit its title, times and responsible person plus objectives, location, materials, development, closure, resources and summary. Bind each input to its corresponding `Activity` field. |
| Action bar | Save updates the existing program. Export generates a local PDF of the program displayed in the editor. |

Keep the active form draft local so typing does not re-render the parent table. Synchronize that activity on blur or after 1000 ms without typing. When switching activity or initiating Save, consolidate pending input first and prevent stale timers from applying it to the wrong draft. Send `{ date, dayGoals, activities }` to `PUT /api/v1/schedules/:id` only on explicit Save. Validate against the API fields before submission. Use the returned detail on success and retain the draft on failure. A read-only user can view and export the detail.

Keep PDF generation in the browser for the sandbox, the schedule summary list and the schedule editor. Render user-entered content as text in the printable document. The exact print layout is open.

## Public sandbox activity grid

- Show **Add Activity** as the only program action while the draft has no activities. Creation and editing use `BlankCanvasForm` with `type`, start time (`startTime`), activity name (`title`) and responsible person (`responsible`). For every type, require a start time, a nonblank name and a nonblank responsible person before saving a new or edited activity. Default to Educational when a draft has no activity type yet.
- Once an activity exists, show a table with start time, activity name, responsible person and actions, in that order. Show the localized type below the activity name. Put **Edit** and **Remove** in the actions column and **Add Activity** below the table. Keep all four columns available with horizontal scrolling on narrow screens.
- Show activities by ascending start time in the grid and in the PDF, including its activity details. Refresh the order after adding an activity or saving a change to its start time. Break ties by creation order.
- Save new activities to local state using their generated IDs and remove rows from that local state. **Save Activity** updates the same row by ID. **Cancel** discards changes made in the editor. Preserve previously saved values for fields hidden by a type change so they are available if the user switches back. Export the localized type and the details that apply to that type.
- Show day goals and the browser PDF export once the draft contains an activity. Retain goals in local state if all activities are removed, and show them again when an activity is added.
- Show the activity date and optional emphasis above the grid once the draft contains an activity. The date is the calendar day on which the program takes place. The emphasis is a short title for the program. Require a valid activity date for PDF export.
- Print the activity date and emphasis above the timetable, followed by day goals and then individual activity details. Format the activity date in the selected language and preserve its calendar day across time zones.

| Activity type | Fields in the sandbox |
| --- | --- |
| **Educational** (`educational`) | The common fields and optional objectives, introduction, description, closure or debrief, and materials. Store materials as an array with one item per nonblank line. |
| **Itinerary** (`itinerary`) | The common fields only. |
| **Group Activity** (`group`) | The educational fields and a multiple-choice list of participating branches. Store selected identifiers in `branches` and show the names Lobatos y Lobeznas, Scouts, Caminantes and Rovers. |

## State, styling and verification

- Use `createSlice`, `createAsyncThunk` and application hooks for shared API data. Key cycle lists by group, schedule lists by cycle and details by schedule ID within the active session. Deduplicate in-flight requests and reuse valid cached results, including empty results. Invalidate private data when the session or group changes. Keep temporary inputs and interaction state local and use React 19 Actions for form submission where applicable.
- Use functional components and explicit Tailwind utility classes. Use mobile-first layouts, visible focus styles and accessible labels for controls. Reuse the existing shared components when their behavior fits.
- Use Vitest and React Testing Library for meaningful interactions. Verify that the sandbox remains local for every session state, access guards route pending educators to `/approval`, leaders can decide applications, schedule cards open the right program and Save includes the latest draft. Cover both save success and failure and the read-only detail view. Exercise `npm run lint` and `npm run build` for frontend code changes.

## Baseline and remaining product decisions

The base supports Google sign-in, onboarding, approval decisions, approved read access and editing of existing schedules by authorized users. The private flow can start from development fixtures. Additional UI specifications are needed for profile editing, per-user permission management and any future administrator screen or persistent schedule creation. The public sandbox remains available while those flows are defined.
