# Frontend specification

This file owns navigation, UI behavior and frontend state boundaries. Use the [backend specification](../mp-back/RULES.md) for API routes, fields, permissions and error responses and the [project rules](../RULES.md) for the shared baseline.

The README describes the integration and local development commands. [Frontend README](README.md)

## Application and local setup

- Use Node 24, Vite, JavaScript and JSX, React 19, React Router 6, Redux Toolkit 2, Tailwind CSS 4 and Axios. Use `src/main.jsx` to wire providers, `src/App.jsx` for routes, `src/core` for session and API infrastructure and `src/features` for `auth`, `cycles`, `schedules` and `sandbox`.
- For local development, serve Vite at `http://localhost:5173`. In `.env.example`, document `VITE_API_URL=http://localhost:3000/api/v1` and `VITE_GOOGLE_CLIENT_ID`. Use the configured API base for private routes. Send `POST /auth/google` to the API origin, outside `/api/v1`. Use the same Google client ID as the backend. `VITE_*` variables are public browser configuration.
- Document `npm ci`, `npm run dev`, `npm run lint`, `npm run build` and `npm test` when the base is implemented. The public sandbox must work with the frontend running by itself. Configure Express, Google and the databases to exercise private flows end to end.
- In Docker Compose, bind Vite to all interfaces inside its container and publish it on the host loopback interface. Pass the host API URL and the shared Google client ID to Vite. Keep the frontend service independently runnable for the public sandbox. [Shared Docker setup](../README.md#run-the-full-stack-with-docker)

## Session and navigation

Use `AuthContext` for the active session, including the token and `SessionUser`. The base keeps the session in memory. Reloading requires Google sign-in again. Configure Axios to use the current token. On sign-out or `401`, clear the session and private Redux data. Handle `403` while preserving the session and display the access error on the affected page.

| Route | Access and behavior |
| --- | --- |
| `/` | Guests go to `/login`. Signed-in users enter their account area or planning according to the permissions confirmed by the API. |
| `/login` | Render the official Google Identity Services button for every account. Exchange the Google credential with the API and keep the returned `{ token, user }` in memory. Send the signed-in account to Profile or return it to the requested planning page when its assignment allows planning. |
| `/profile` | Show the signed-in Google profile, active assignment, addressed invitations, and role-management actions available to the account. |
| `/cycles` | Group leaders see cycles across the branches of their group. Branch leaders, educators and protagonists see cycles of their assigned branch. Each card shows the cycle name, branch, date range and status and links to its programs. |
| `/cycles/:cycleId/schedules` | Show the program summaries in the selected cycle when they are within the user's authorized scope. The cards show the date and activity count and link to the program detail. The export action generates a PDF of the displayed summaries. |
| `/cycles/:cycleId/schedules/:scheduleId` | View goals and activities when the API grants read access. Verify `ScheduleDetail.cycleId` matches the route. Show editing, removal and feedback controls according to the resource capabilities. Export the program locally. |
| `/schedule` | Public sandbox for all session states. Start with **Add Activity**, then manage and export the local draft in the browser. Opening and using this route makes no backend request or API-backed Redux dispatch. |
| `/members` | Placeholder for the protagonist member summary. It displays a local availability message until the member feature is developed. |

Private guards route guests to `/login`. A successful Google sign-in allows users to access their profile and invitations. Refresh the active assignment when opening a private planning route and when the planning tab regains focus. Planning requires an active assignment with the appropriate group and branch scope. Show distinct loading, empty and error states, including `403` and `404`. Use server-provided permissions for controls and route guards. The API authorizes every operation.

## Profile, invitations and role management

- From **Profile**, show the Google profile and the single active role and scope confirmed by the API. Administrators can register scout groups and designate a group leader directly for a registered group by Google email or by entering the ID of an existing profile.
- Give the group leader a control in **Profile** to invite educators or protagonists and manage their roles. Require the group leader to select a branch in their own group. Offer direct promotion to branch leader for existing educators of that branch.
- Show invitations addressed to the user within **Profile** after Google sign-in, with the proposed role, group and branch. Offer explicit acceptance. Refresh the profile and available actions from the API after acceptance.
- Accounts without an active assignment can use **Profile** and the public sandbox. Access for a new educator or protagonist comes through a group leader invitation. The authorized role manager changes assignments. The account displays the active assignment returned by the API after a direct designation or promotion.
- For an invitation to another group, explain that acceptance replaces the current assignment. Show any transfer restriction returned by the API and retain the pending invitation. After a transfer, show the destination group and clear cached data from the origin group.
- In group membership management, identify branches without an active branch leader so the group leader can promote a replacement from that branch. [Transfer rules](../mp-back/RULES.md#group-transfers)

### Scout group details

Use the [group details contract](../mp-back/RULES.md#scout-group-hierarchy-and-profile-data).

- In **Profile**, show the assigned scout group's name, official number, official email, district, zone and foundation date for group leaders, branch leaders, educators and protagonists. Show an unset date as **Not provided**. Accounts without a group assignment have no assigned group section.
- Let the active group leader edit or clear only the foundation date of their assigned group. Display the foundation date as read-only for other viewers. In **Manage scout groups**, let administrators update an existing group's official email.
- When an administrator registers a new group, require a district selection and display its zone with its number so that districts with the same number can be distinguished. Show the registered group with an unset foundation date.

### Optional AI settings

Defer the Profile form until the activity-generation integration has a provider and deployment that permit the intended audience, including protagonists who may be minors. The setting is optional and has no effect on Google sign-in, Profile or activity editing.

For a future eligible integration that uses personal Gemini credentials, ask for one value labeled **Gemini API key**, issued through Google AI Studio. Use the current signed-in account to associate it with the user. Show whether a key is configured and give the user controls to replace or remove it. Keep the field empty by default and send the value to the backend only on explicit submission. [Backend credential requirements](../mp-back/RULES.md#optional-ai-credentials)

## Global navigation

Use `src/components/NavBar.jsx` on all screens. Keep the header visible at the top and the application title linked to `/`. Use a two-column grid for the main actions on phones and a horizontal layout from the `md:` breakpoint. Mark the active page and use visible focus styles and touch-friendly controls.

| Action | Destination and behavior |
| --- | --- |
| **New Activity** | Opens the local sandbox at `/schedule`, where the user can add an activity to a draft. |
| **Program Cycles** | Opens `/cycles` through the route guards. Show the link to accounts with a planning assignment. |
| **Member Summary** | Opens the protagonist member summary placeholder at `/members`. |
| **Log In / Profile** | Guests open `/login`. Signed-in users can expand **Profile** to view their name and email, access invitations and scoped role management when available, and select **Sign Out**. |
| **Language** | Switches between English and Spanish from the control next to **Log In / Profile** in every session state. |

Keep **New Activity** available in every session state. Read session and assignment details from `AuthContext` and use the API capabilities to show private planning and role-management actions. Define access to the protagonist member summary as part of the member feature.

Bundle the translations for navigation, sign-in, Profile, private planning, and browser-generated PDFs in `src/core/i18n/translations.js`. Switch languages without reloading, requesting a translation file or clearing the active draft. Default to English and remember the selection in browser storage when available.

## Schedule detail and editor

Use the canonical `ScheduleDetail` and `Activity` field names from the [API contract](../mp-back/RULES.md#api-fields-and-validation). Render the following sections.

| Area | Behavior |
| --- | --- |
| `GoalsList` | Render `dayGoals` as editable text rows with add and remove controls. A new row starts empty. Omit empty draft goals when preparing the save payload. |
| `ProgramLinks` | Show the program's optional links. Only users with the `editProgram` capability can add, edit or remove them. |
| `ActivitiesTable` | Render a chronological table with start time, end time, title, responsible person and permitted actions. Add activities with a stable client-generated ID and empty editable fields. Select an activity by ID to view or edit it. |
| `ActivityDetailForm` | Show the selected activity in read-only mode or enable permitted edits. Bind inputs to the corresponding `Activity` fields. |
| Feedback | For the planned program-level flow, offer a single feedback section in the program detail. Let group leaders post within their group and display feedback to authorized readers, including protagonists of the program's branch. |
| Action bar | Save submits changes the requester is authorized to make. Export generates a local PDF of the program displayed. |

Keep the active form draft local so typing does not re-render the parent table. Synchronize the activity on blur or after 1000 ms of inactivity. When switching activity or initiating Save, consolidate pending input first and prevent stale timers from applying it to the wrong draft. Submit authorized writes only on explicit Save and validate against the API contract. Use the returned detail on success and retain the draft on failure. A read-only user can view and export the detail.

Show cycle creation, editing and removal and program creation and removal to the leader of the assigned branch. Branch leaders and educators can add, edit or remove activities and edit program dates, emphasis, goals and links within that branch. Use the specific API capabilities to determine which controls are available for each resource.

When cycle deletion returns `CYCLE_HAS_SCHEDULES`, show a localized message explaining that the associated programs must be deleted first.

Keep PDF generation in the browser for the sandbox, the schedule summary list and the schedule editor. Escape all user-entered text and validate URLs before using them in the print document.

### Program links and PDF

- Provide localized controls for editable HTTP or HTTPS links, including videos and direct images. Omit blank rows. Show an inline error for invalid addresses and prevent saving or exporting until corrected. The private editor saves links with the other program metadata. The sandbox keeps them in its local draft.
- List the links after the activity details in a program PDF. Include each URL as a clickable link. In automatic mode, recognize common image extensions in the URL path, including when the URL has query parameters. An editor can select **Image** for a direct image URL without an extension.
- Load eligible images in the browser when exporting. Give them up to five seconds to load and decode. Retain the clickable URL if a preview is unavailable. Fit images within the printable width and an 80 mm by 55 mm box using the print document's CSS. Preserve proportions and keep smaller images at their natural size.

### Concurrent activity editing

In the planned editor, keep the loaded version of each activity separately from the local draft. On Save, submit only the user's changes, including the loaded version for edits and removals. Use the returned program after a successful save to refresh activities the user left untouched. [Save contract](../mp-back/RULES.md#concurrent-activity-editing)

On `ACTIVITY_CONFLICT`, preserve the local draft and show the latest saved values and update date alongside the conflicting activity. If someone removed the activity, show that state. Let the editor accept the latest saved version or explicitly reapply the local changes against it before retrying.

### Program feedback

In the planned flow, show the program's feedback thread in its detail view independently of activity selection. Confirm program deletion with a notice that its feedback will also be removed. Cycle screens have no feedback of their own. [Feedback ownership](../mp-back/RULES.md#program-feedback-ownership)

## Cycle objectives and program dates

These requirements describe the planned cycle and program UI. [Data and validation rules](../mp-back/RULES.md#cycle-objectives-and-program-dates)

- Let branch leaders add optional objectives when creating or editing a cycle. In the program editor, show the parent cycle's objectives as suggestions beside the day goals. Offer an explicit action to add a suggestion as a day goal and keep free-text goal entry available.
- Highlight a suggestion in green once it is linked to a day goal in the current program. Include a localized text indicator so the meaning is visible without color. Update the highlight as the draft changes and update cycle-wide usage after a successful save.
- Show a program date in red when it falls before the start or after the end of its cycle. Include a localized warning in the list and in the program view or editor, and allow the authorized user to create or save the program. Recalculate the warning when the date or the cycle range changes.

Choose the cycle-wide usage display before implementing it. Each option uses the same saved objective references.

| Option | What the cycle shows |
| --- | --- |
| Count | An indicator such as **Used in 3 programs** next to each objective. |
| Program list | The dates and emphasis of the programs that use each objective, with links to their details. |
| Count with expandable list | A compact count that expands into the list of programs and their links. |

## Public sandbox activity grid

- Show **Add Activity** as the only program action while the draft has no activities. Creation and editing use `BlankCanvasForm` with `type`, start time (`startTime`), activity name (`title`) and responsible person (`responsible`). For every type, require a start time, a nonblank name and a nonblank responsible person before saving a new or edited activity. Default to Educational when a draft has no activity type yet.
- Once an activity exists, show a table with start time, activity name, responsible person and actions, in that order. Show the localized type below the activity name. Put **Edit** and **Remove** in the actions column and **Add Activity** below the table. Keep all four columns available with horizontal scrolling on narrow screens.
- Show activities by ascending start time in the grid and in the PDF, including its activity details. Refresh the order after adding an activity or saving a change to its start time. Break ties by creation order.
- Save new activities to local state using their generated IDs and remove rows from that local state. **Save Activity** updates the same row by ID. **Cancel** discards changes made in the editor. Preserve previously saved values for fields hidden by a type change so they are available if the user switches back. Export the localized type and the details that apply to that type.
- Show day goals, program links and the browser PDF export once the draft contains an activity. Retain goals and links in local state if all activities are removed, and show them again when an activity is added.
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
- Use Vitest and React Testing Library for meaningful interactions. Verify that the sandbox remains public, the intended invitee can accept an invitation, profile controls follow the current role and scope, schedule cards open the right program and Save includes the latest draft. Cover role-specific actions, feedback, save success and failure, and the protagonist's read-only detail view. Exercise `npm run lint` and `npm run build` for frontend code changes.

## Integrated development

Use the same Google OAuth web client ID in both packages and authorize the Vite origin for Google and the API. Seed or provision the required roles to exercise the private flows. [Frontend setup](README.md#local-development) · [Backend verification](../mp-back/RULES.md#verification)
