# Project Plan & Architectural Rules

## 1. Frontend Architecture (React + Redux + Tailwind)

All routing is managed via React Router. Tailwind classes must be explicit. If this is posible and eficient use Redux to handle the memory

### 1.1 App Navigation & Pages Matrix

### Page: Login & Onboarding (`/login`)

- **Access:** Public (Unauthenticated only).
- **Core Component:** `GoogleLoginButton` (Triggers Google OAuth2 flow exclusively. No classic email/password forms allowed).
- **Onboarding Workflow (First-Time Login):**
  - **Rule A (New User Detection):** If the Google account has no associated profile in the database, redirect to a blocking `/onboarding` screen.
  - **Rule B (Group Assignment):** The onboarding screen must request a single input: `scoutGroupNumber`.
  - **Rule C (Pending Status):** Upon submission, the user profile status is set to `PENDING_APPROVAL` and redirected to a "Waiting for Approval" view, blocking access to `/cycles`.

### User Roles & Permissions Matrix

The system recognizes three explicit roles mapped inside the user profile schema:

1. **Administrator (`ADMIN`):**
   - **Creation:** Pre-seeded or created via internal database/backend. No Google login required.
   - **Capabilities:** Registers the official corporate accounts for Scout Groups. Assigns the `GROUP_LEADER` role to specific users. Only Admins can modify a Group's official number once created.
2. **Group Leader (`GROUP_LEADER`):**
   - **Creation:** Assigned by the `ADMIN`.
   - **Capabilities:** Managing profile workspace. Accesses a dashboard to **Accept/Reject** pending `EDUCATOR` applications claiming to belong to their group number. Manages read/write permissions for cycles inside their specific group.
3. **Educator (`EDUCATOR`):**
   - **Creation:** Self-registered via Google Account + Onboarding.
   - **Capabilities:** Selects a group number during onboarding. Once status transitions from `PENDING` to `APPROVED` by their `GROUP_LEADER`, they gain access to `/cycles` scoped exclusively to their approved group. Can edit their own profile configurations (except group number if locked by business rules).

### Frontend Routing & Authorization Guard Rules

- **Rule 1 (Pending Guard):** Any user with `status: PENDING_APPROVAL` attempting to access private routes (`/cycles`, `/schedule`) must be automatically intercepted and rerouted to the "Waiting for Approval" screen.
- **Rule 2 (Group Isolation):** The UI layer must filter all data endpoints. An `EDUCATOR` or `GROUP_LEADER` from Group X must never see or intercept cycles belonging to Group Y.

### Page: Cycles Dashboard (`/cycles`)

- **Access:** Authenticated Users.
- **Data Points:** Array of `cycles` objects (id, name, dateRange, status).
- **Core Components:**
  - `CyclesGrid`: A standard layout displaying cycle items.
  - `CycleCard`: Individual card showcasing cycle status and a action button to view schedules.
- **Actions:** Click Card ➔ Navigate to `/cycles/:cycleId/schedules`.

### Page: Cycle Schedules (`/cycles/:cycleId/schedules`)

- **Access:** Authenticated Users (scoped to chosen cycle ID).
- **Data Points:** Array of `schedules` linked to current `:cycleId`.
- **Core Components:**
  - `SchedulesGrid`: Layout displaying the cycle's programs.
  - `ScheduleCard`: Display item with program summary metadata.
  - `ExportButton`: Top-bar button element for PDF generation.
- **Actions:** - Click Card ➔ Navigate to `/cycles/:cycleId/schedules/:scheduleId`.
  - Click Export ➔ Trigger local PDF export function (Layout TBD).

### Page: Schedule Detail & Editor (`/cycles/:cycleId/schedules/:scheduleId`)

- **Access:** Authenticated Users.
- **Data Points:** Single `schedule` object containing nested array of `activities` (time, title, description, duration).
- **Core Components:**
  - `ActivityTimeline`: Chronological layout of the day's scout activities.
  - `ActionBar`: Bottom or top panel containing operation triggers.
- **Actions:**
  - Click "Save/Update" ➔ Trigger HTTP PUT request to backend API.
  - Click "Export" ➔ Trigger local PDF export function.

### Page: Sandbox Schedule Creator (`/schedule`)

- **Access:** Public / Unauthenticated (No Auth Required).
- **Data Points:** Local React state array of transient `activities` (Non-persistent).
- **Core Components:**
  - `BlankCanvasForm`: Input fields to dynamically add/remove custom activities to local state.
  - `SandboxActionBar`: Contains a single download trigger.
- **Actions:**
  - Click "Export to PDF" ➔ Compile local state into client-side PDF download.
  - _Constraint:_ Block all API backend dispatch calls on this route.

## 1.2 Schedule Detail - Data Schema & Section UI Matrix

### Section 1: Day Goals Manager (`GoalsList`)

- **Data Type:** Array of strings: `goals: string[]`
- **UI Element:** A vertical list of N items with a deletion trigger per item.
- **Actions:** - Click "+" button ➔ Append a new empty string to the `goals` array.

### Section 2: Activities Schedule Table (`ActivitiesTable`)

- **Data Type:** Array of `Activity` objects: `activities: Activity[]`
- **Activity Object Schema:**
  ```typescript
  interface Activity {
    id: string; // Unique identifier (UUID or database ID)
    startTime: string; // Format: HH:MM
    endTime: string; // Format: HH:MM
    title: string; // Activity Name
    responsible: string; // Person in charge
    // Deep Detail Fields (Linked to Section 3)
    objectives: string;
    location: string;
    materials: string;
    development: string;
    closure: string;
    resources: string;
    summary: string; // Concrete idea of the activity
  }
  ```
- **UI Layout:** A standard grid/table with columns: [Start Time | End Time | Activity Name | Responsible | Actions].
- **Actions:**
  - Click Bottom-Right "+" button ➔ Append a new Activity object with default empty fields to the array.
    -Click "Paintbrush" (Edit) icon ➔ Set current Activity object as the global/local activeSelectedActivity state.

### Section 3: Deep Detail Editor (ActivityDetailForm)

- **UI Condition:** Only visible/active when an Activity item from Section 2 is selected for modification.
- **UI Layout:** A form grid consisting of textareas and input fields mapping 1:1 to the selected Activity fields.
- **Form Fields Map:**
  - nombre ➔ Maps to activity.title
  - objetivos ➔ Maps to activity.objectives
  - lugar ➔ Maps to activity.location
  - materiales ➔ Maps to activity.materials
  - desarrollo ➔ Maps to activity.development
  - cierre ➔ Maps to activity.closure
  - recursos ➔ Maps to activity.resources
  - idea concreta / resumen ➔ Maps to activity.summary
- **Data Synchronization & UX Optimization Rules:**
  - **Rule A (Local State Buffering):** The `ActivityDetailForm` must manage inputs using a local independent React state (or controlled form state). Do NOT dispatch changes directly to the parent array/Redux store on every single keystroke.
  - **Rule B (Component Re-render Isolation):** Only the form inputs should re-render during typing. The parent `ActivitiesTable` must remain static during active typing.
  - **Rule C (State Consolidation):** Flush and synchronize the local form state back to the parent `activities` array/Redux store ONLY when:
    1. The input triggers an `onBlur` event (user clicks outside).
    2. An internal `debounce` timer of 1000ms expires after the user stops typing.
  - **Rule D (Backend Saving Constraint):** To minimize server overhead, do NOT trigger HTTP requests during typing. Network persistence must be strictly deferred to the explicit click event of the "Save / Update" action bar button.

## 1.3 Global Component Specification: Navbar (`src/components/Navbar.jsx`)

The Navbar is a responsive global header wrapper present on all application screens. It adjusts its internal layout and actions dynamically based on the current state fetched from `AuthContext` (User Authentication, Approval Status, and Group Association).

#### 1. Layout Structure

- **Container Styling:** Fixed top-bar with a clean, row-based flex alignment (`flex justify-between items-center h-16 px-6 bg-white border-b`).
- **Left-Zone (Branding & Root Navigation):**
  - Contains the application branding logo and title text.
  - Clicking this entire zone redirects the user to the landing Dashboard root route (`/`).
- **Right-Zone (Contextual Navigation & User Status):**
  - Aligns all items to the right using dynamic rendering conditions.

#### 2. Conditional Rendering Rules Matrix (Right-Zone)

The Right-Zone must adapt instantly to one of the following three mutually exclusive user scenarios:

| Scenario                                | Condition in AuthContext                                                   | Visible Elements (Right-Zone)                                                         | Actions                                                                                                  |
| :-------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------- |
| **A. Unauthenticated User**             | `!user`                                                                    | 1. "Create Program" Button<br>2. "Login" Button                                       | - Create: Navigates to `/schedule` (Sandbox)<br>- Login: Navigates to `/login`                           |
| **B. Logged In / Onboarding / Pending** | `user && (!user.scoutGroupNumber \|\| user.status === 'PENDING_APPROVAL')` | 1. "Create Program" Button<br>2. User Profile Photo / Avatar                          | - Create: Navigates to `/schedule`<br>- Avatar: Displays user dropdown (Sign Out option)                 |
| **C. Fully Approved / Associated**      | `user && user.scoutGroupNumber && user.status === 'APPROVED'`              | 1. "My Cycles" Button<br>2. "Create Program" Button<br>3. User Profile Photo / Avatar | - My Cycles: Navigates to `/cycles`<br>- Create: Navigates to `/schedule`<br>- Avatar: Displays dropdown |

#### 3. Core Constraints for Copilot

- **Data Source Isolation:** The Navbar must strictly consume the login token and user object from `AuthContext`, never directly from `localStorage` or asynchronous endpoint fetches during mount.
- **Button Behavior:** The "Create Program" button must always direct to `/schedule` (the ephemeral frontend sandbox), ensuring no backend tracking cookies or dispatch actions are initialized by its routing trigger.

---

## 2. Backend Architecture (Express API & Security)

Strict enforcement of authentication, route guarding, and modular routing.

## 2.1 Backend Architecture & API Routes (Express + NoSQL)

### Base Resource Routes Matrix

All endpoints (except public authentication routes) must be prefixed with `/api/v1`.

#### 1. Users Network Management (`/api/v1/users`)

- **Endpoints Structure:**
  - `POST /auth/google` ➔ Handles Google OAuth token exchange, profile creation, and JWT emission.
  - `PUT /users/onboarding` ➔ Updates first-time user profile with `scoutGroupNumber` and sets status to `PENDING_APPROVAL`.
  - `GET /users/pending` ➔ **(GROUP_LEADER only)** Fetches list of educators awaiting approval for their group.
  - `PATCH /users/:id/approve` ➔ **(GROUP_LEADER only)** Transitions an educator's status to `APPROVED`.

#### 2. Program Cycles (`/api/v1/cycles`)

- **Data Context (NoSQL Document Structure Note):** Each cycle document embeds metadata pointing to its owner `scoutGroupNumber` and target scout branch/section (e.g., Lobatos, Scouts, Caminantes).
- **Endpoints Structure:**
  - `GET /cycles` ➔ Fetches cycles scoped strictly to the authenticated user's approved `scoutGroupNumber`.
  - `POST /cycles` ➔ **(Write Permission Required)** Creates a new program cycle for the user's group.
  - `DELETE /cycles/:id` ➔ **(GROUP_LEADER or creator only)** Removes a specific cycle.

#### 3. Day Schedules & Activities (`/api/v1/schedules`)

- **Data Context (NoSQL Document Structure Note):** Schedules are stored as rich documents containing metadata, reference to parent `cycleId`, and an array of embedded `Activity` sub-documents to ensure ultra-fast atomic reads.
- **Endpoints Structure:**
  - `GET /schedules?cycleId=XYZ` ➔ Fetches all schedule cards belonging to a specific cycle.
  - `GET /schedules/:id` ➔ Fetches the deep detail of a single day program and its activities array.
  - `PUT /schedules/:id` ➔ **(Write Permission Required)** Saves or updates the entire schedule layout, day goals, and activities.

---

### 2.2 Security, Authentication & Access Control Middlewares

The backend application must chain three mandatory security layers to protect `/cycles` and `/schedules` endpoints:

- **Middleware 1: Authentication Guard (`requireAuth`)**
  - **Behavior:** Validates the incoming JWT from the HTTP `Authorization: Bearer <token>` header. Decodes user metadata (`id`, `role`, `status`, `scoutGroupNumber`) and injects it into the request object (`req.user`).

- **Middleware 2: Verification Status Guard (`requireApprovedStatus`)**
  - **Behavior:** Blocks any request targeting `/cycles` or `/schedules` if `req.user.status` is NOT explicitly `APPROVED`. Returns an immediate HTTP 403 Forbidden status if the user is still `PENDING_APPROVAL`.

- **Middleware 3: Workspace Multi-Tenancy Guard (`verifyGroupIsolation`)**
  - **Behavior:** A dynamic operational check. Before serving or modifying any cycle or schedule document, the middleware must cross-reference the requested document's `scoutGroupNumber` property against `req.user.scoutGroupNumber`.
  - **Constraint:** If the values do not match, the API must abort execution immediately and respond with an HTTP 403 Forbidden status, preventing data scraping across different Scout Groups. |

---

## 3. AI Generation Prompting Constraints (Credit-Saving Rules)

- **Rule 1:** When generating code, output ONLY the code. Do not include markdown explanations, summaries, or introductory text.
- **Rule 2:** Do not write boilerplate code that is already standard (like basic imports if not necessary). Focus strictly on the logic requested.
- **Rule 3:** All code comments must be concise and written in English.

---

## 4. Database & Polyglot Persistence Specification

The application implements a Hybrid Polyglot Persistence architecture, splitting data storage into an relational engine for core identity management and a NoSQL document engine for dynamic content.

---

### 4.1 Relational Storage (PostgreSQL / SQL Server): Core Identity & RBAC

- **Purpose:** Manages system users, strict hierarchical roles, group assignments, and authorization constraints.

#### Tables Schema Matrix

##### `Users` Table

- **Purpose:** Stores core user profiles and identity status.
- **Fields:**
  - `id`: `UUID` (Primary Key)
  - `google_id`: `VARCHAR(255)` (Unique, Nullable for Admin accounts)
  - `email`: `VARCHAR(255)` (Unique)
  - `full_name`: `VARCHAR(255)`
  - `role`: `ENUM('ADMIN', 'GROUP_LEADER', 'EDUCATOR')`
  - `status`: `ENUM('PENDING_APPROVAL', 'APPROVED')`
  - `scout_group_id`: `UUID` (Foreign Key ➔ `ScoutGroups.id`, Nullable)
  - `created_at`: `TIMESTAMP`

##### `ScoutGroups` Table

- **Purpose:** The source of truth for registered official Scout Groups.
- **Fields:**
  - `id`: `UUID` (Primary Key)
  - `group_number`: `INTEGER` (Unique)
  - `group_name`: `VARCHAR(255)`
  - `created_at`: `TIMESTAMP`

---

### 4.2 Document Storage (MongoDB): Dynamic Planning Systems

- **Purpose:** Manages highly flexible, nested scout planning structures. Data isolation relies on embedding the relational identity strings (`scoutGroupNumber`) directly into the documents.

#### Collections Schema Matrix

##### `cycles` Collection

- **Purpose:** Stores the high-level planning cycles.
- **Document Document Model:**

```json
{
  "_id": "ObjectId",
  "scoutGroupNumber": 123,
  "branchName": "Lobatos",
  "cycleName": "Primavera 2026",
  "startDate": "ISODate",
  "endDate": "ISODate",
  "status": "ACTIVE",
  "createdAt": "ISODate"
}
```

- **schedules Collection**
  - Purpose: Stores the granular day programs and their underlying activities.
- **Document Document Model:**

```JSON
{
    "\_id": "ObjectId",
    "cycleId": "ObjectId",
    "scoutGroupNumber": 123,
    "date": "ISODate",
    "dayGoals": ["string"],
    "activities": [
        {
            "id": "string/UUID",
            "startTime": "HH:MM",
            "endTime": "HH:MM",
            "title": "string",
            "responsible": "string",
            "objectives": "string",
            "location": "string",
            "materials": "string",
            "development": "string",
            "closure": "string",
            "resources": "string",
            "summary": "string"
        }
    ],
    "createdAt": "ISODate"
}
```

### 4.3 Cross-Database Synchronization Rules

- **Rule A (Foreign Keys Over Engines):** MongoDB collections must never attempt to store deep relational user information. They must store strictly the scoutGroupNumber (integer) or cycleId (ObjectId) as reference pointers.
- **Rule B (Query Joining Restraint):** When fetching a schedule, the backend must use the req.user.scoutGroupNumber extracted from the SQL token session to match the MongoDB scoutGroupNumber attribute directly. Joint queries between SQL and NoSQL engines during runtime execution are strictly prohibited.

## 5. Testing & Code Generation Policy (Credit Optimization)

The application enforces a strict "Code + Test" generation rule. Copilot must follow these compressed architectural constraints to prevent bloated code and token waste:

- **Rule A (Atomic Coupling):** For every new file created (e.g., `userController.js` or `useDebounce.js`), Copilot must immediately generate its companion test file (e.g., `userController.test.js` or `useDebounce.test.js`) in the same directory.
- **Rule B (Stack Specifications):**
  - **Backend:** Use **Jest** + **Supertest**. Focus strictly on testing HTTP Status Codes (200, 401, 403) and input validation boundaries.
  - **Frontend:** Use **Vitest** + **React Testing Library**. Test only the core interactions (e.g., clicking a button fires the expected handler). Do NOT test standard CSS/Tailwind rendering.
- **Rule C (No Mock Bloat):** Avoid generating massive mock datasets inside test files. Use minimal, inline stub objects.
- **Rule D (Stop Condition):** If a test requires setting up complex end-to-end database connections, abort automatic test generation and write a single, basic smoke test instead.
