# Frontend Architecture

This frontend follows the project rules for a React + Redux + Tailwind application with React Router for navigation, feature-based folders for business modules, and explicit Tailwind utility classes for UI implementation.

## 1. App Structure

src/
├── App.jsx # Root application shell and route configuration.
├── main.jsx # App entry point; wires Redux store, router, and auth providers.
├── index.css # Global styles and Tailwind entry directives.
│
├── core/ # Shared infrastructure and cross-cutting concerns.
│ ├── api/
│ │ └── axiosClient.js # Shared API client with base URL and auth token handling.
│ ├── context/
│ │ └── AuthContext.jsx # Authentication context for user session, status, and group association.
│ └── guards/
│ ├── AuthGuard.jsx # Protects private routes for unauthenticated users.
│ └── StatusGuard.jsx # Blocks access while the user is still pending approval.
│
├── store/ # Redux Toolkit configuration.
│ ├── index.js # Store setup and slice composition.
│ └── hooks.js # Typed dispatch and selector hooks.
│
├── components/ # Shared presentational UI building blocks.
│ ├── Button.jsx # Reusable button variants.
│ ├── Input.jsx # Standardized input field with validation states.
│ ├── NavBar.jsx # Global responsive header with contextual actions.
│ └── Table.jsx # Flexible table layout component.
│
├── features/ # Feature-based modules with isolated logic and UI.
│ ├── auth/
│ │ ├── components/
│ │ │ ├── GoogleLoginButton.jsx
│ │ │ └── OnboardingForm.jsx
│ │ ├── pages/
│ │ │ ├── LoginPage.jsx
│ │ │ └── OnboardingPage.jsx
│ │ └── authSlice.js # Auth-related metadata and onboarding state.
│ │
│ ├── cycles/
│ │ ├── components/
│ │ │ ├── CycleCard.jsx
│ │ │ └── CyclesGrid.jsx
│ │ ├── pages/
│ │ │ └── CyclesDashboardPage.jsx
│ │ └── cycleSlice.js # Cycle list and cycle-scoped data state.
│ │
│ ├── schedules/
│ │ ├── components/
│ │ │ ├── ActivitiesTable.jsx
│ │ │ ├── ActivityDetailForm.jsx
│ │ │ └── GoalsList.jsx
│ │ ├── hooks/
│ │ │ └── useDebounce.js # Debounced sync for form editing UX.
│ │ ├── pages/
│ │ │ ├── SchedulesListPage.jsx
│ │ │ └── ScheduleDetailPage.jsx
│ │ └── schedulesSlice.js # Shared schedule state and selected activity state.
│ │
│ └── sandbox/
│ ├── components/
│ │ ├── BlankCanvasForm.jsx
│ │ └── ExportPDFButton.jsx
│ └── pages/
│ └── SandboxPage.jsx
│
└── utils/
└── pdfExporter.js # Shared PDF export helper for schedules and sandbox content.

## 2. Routing and Page Responsibilities

The app is organized around the following public and protected routes:

- /login: public login experience with Google OAuth only.
- /onboarding: first-time user registration and scout group assignment.
- /cycles: authenticated dashboard of approved cycles.
- /cycles/:cycleId/schedules: cycle-scoped schedule list.
- /cycles/:cycleId/schedules/:scheduleId: detailed schedule editor.
- /schedule: public sandbox creator that stays local and does not dispatch backend calls.

## 3. State Management Rules

- Use Redux Toolkit for global, shared data such as cycles, schedules, and auth metadata.
- Keep transient UI state local when it is tied to a single form or interaction.
- Use local form buffering for the schedule detail editor so typing does not trigger immediate parent re-renders or network calls.
- Preserve the single source of truth by fetching shared data once at the feature or layout level.

## 4. UI and Styling Conventions

- Build components with functional React components and arrow function syntax.
- Use Tailwind utility classes directly; avoid inline style objects for layout and visual design.
- Keep responsiveness mobile-first with explicit md:/lg: breakpoints.
- Keep the navbar context-aware and driven by AuthContext rather than localStorage or ad-hoc fetches.

## 5. Access and Authorization Expectations

- Pending users must be redirected away from private routes.
- Approved users should only access data scoped to their own scout group.
- The sandbox route must remain unauthenticated and free of API-backed state mutations.
