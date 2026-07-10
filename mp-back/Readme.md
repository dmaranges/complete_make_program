# Backend Architecture

This backend follows the project rules for an Express API with clear separation between routes, controllers, services, middleware, and persistence layers. The API is organized around authenticated and scoped endpoints under /api/v1 and uses a layered security chain for protected resources.

## 1. Project Structure

src/
├── app.js # Express bootstrap file that mounts middleware and route modules.
├── server/
│ ├── server.js # Application entry point; sets up CORS, JSON parsing, error handling, and DB startup.
│ └── config/
│ ├── sqlDb.js # SQL/relational connection initialization.
│ └── mogoDb.js # MongoDB connection initialization.
│
├── middlewares/ # Request guards and authorization checks.
│ ├── requireAuth.js # Validates JWT and injects req.user.
│ ├── requireStatus.js # Blocks non-approved users from protected routes.
│ ├── checkIsolation.js # Enforces scout-group access isolation.
│ ├── generalValidation.js # Shared payload validation helpers.
│ └── validateBook.js # Domain-specific validation for book-related routes.
│
├── models/ # Persistence schemas split by storage engine.
│ ├── sql/
│ │ ├── User.js # SQL identity and RBAC profile model.
│ │ └── ScoutGroup.js # Official scout group registry model.
│ └── nosql/
│ ├── Cycle.js # MongoDB cycle document schema.
│ └── Schedule.js # MongoDB schedule document schema with embedded activities.
│
├── controllers/ # HTTP handlers that coordinate requests and business logic.
│ ├── users.controller.js # User onboarding, status updates, approvals, and profile handling.
│ ├── cycles.controller.js # Cycle CRUD and access-scoped operations.
│ ├── schedules.controller.js # Schedule reads, updates, and nested activity mutations.
│ └── bookController.js # Legacy/adjacent book domain handler.
│
├── services/ # Business logic layer for reusable domain operations.
│ ├── cycleService.js # Cycle-related domain workflows.
│ └── bookService.js # Book-related business logic.
│
├── routes/ # Route modules mounted under /api/v1.
│ ├── auth.routes.js # Public authentication and token exchange routes.
│ ├── users.routes.js # User onboarding and approval-related routes.
│ ├── cycles.routes.js # Protected cycle endpoints.
│ ├── schedules.routes.js # Protected schedule endpoints.
│ ├── userRoutes.js # Legacy alias or compatibility route entry.
│ ├── cycleRoutes.js # Legacy alias or compatibility route entry.
│ ├── scheduleRoutes.js # Legacy alias or compatibility route entry.
│ ├── bookRoutes.js # Legacy/adjacent book routes.
│ ├── forumRoutes.js # Forum-related routing placeholder.
│ └── \*.test.js # Route-focused tests for auth, users, cycles, and schedules.
│
└── utils/ # Shared helper utilities.

## 2. Routing and API Conventions

- All protected API endpoints should be mounted under /api/v1.
- Public authentication routes should remain separate from protected user, cycle, and schedule endpoints.
- Route modules should stay focused on HTTP concerns and delegate business logic to controllers or services.
- Controllers should validate inputs and pass errors through the Express error middleware.

## 3. Security and Access Control Chain

Protected resources should be guarded in this order:

1. requireAuth
   - Validates the JWT from the Authorization header.
   - Loads user metadata into req.user.

2. requireStatus
   - Blocks access when the user is still PENDING_APPROVAL.

3. checkIsolation
   - Confirms the target resource belongs to the authenticated user's scout group.

This order ensures that unauthenticated requests are rejected first, pending users are blocked before data access, and cross-group data access is prevented.

## 4. Data Layer Boundaries

- SQL models handle identity, role, and group ownership information.
- MongoDB models handle dynamic planning resources such as cycles and schedules.
- The backend should not perform cross-database joins at request time; it should rely on the scoutGroupNumber value already present in the authenticated request context.

## 5. Validation and Error Handling

- Validate req.params, req.body, and req.query before using them in persistence operations.
- Wrap async handlers in try/catch and forward errors with next(error).
- Avoid leaking stack traces or sensitive runtime details in production responses.

## 6. Testing Expectations

- Keep route tests close to the corresponding route module.
- Focus tests on status codes, authentication failures, approval-state blocking, and group-isolation enforcement.
- Avoid over-mocking when a lightweight integration-style test is sufficient.
