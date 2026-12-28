# Backend and Frontend Working Guide

See [RULES.md](RULES.md) for shared rules and the change log. The functional specifications are in [mp-front/RULES.md](mp-front/RULES.md) and [mp-back/RULES.md](mp-back/RULES.md). Before editing, trace the flow from the entry point to persistence or the user interface. Verify the current state against the package manifests, lockfiles, and code that runs.

## Specification Maintenance

Whenever you add, change, move, or remove a specification, update the affected package specification and the root `RULES.md` in the same change. Record what changed in the root file and link to the affected specifications. If a shared requirement changes, update its rule at the root. If a change affects the API contract or a flow that spans both applications, update both package specifications and verify that they agree.

## Skills in `.github`

| Skill | How to apply it |
| --- | --- |
| [express-backend](.github/skills/express-backend/SKILL.md) | Organize the API with `express.Router()`, validate inputs, enforce permissions before accessing resources, and centralize error handling. |
| [react-tailwind-redux](.github/skills/react-tailwind-redux/SKILL.md) | Organize the frontend by feature. Use React 19 Actions for form submissions, Redux Toolkit for shared data, and explicit Tailwind utilities. |
| [code-localization](.github/skills/code-localization/SKILL.md) | Write technical comments and log messages in English when adding or editing code. Add English JSDoc to every new Express route or React component, including parameters and return values. Preserve the language of UI text and the API message contract. |

## Repository Status and Priorities

| Priority | Finding | Proposed improvement |
| --- | --- | --- |
| 1 | `mp-back` starts from `src/server.js` and listens on port `3000` by default. `src/app.js` mounts `/cycles` and prototype routes. The client and `.env.example` point to `5000/api/v1`. | Coordinate changes to the port, URL, and route prefixes. Mount each router at its resource path and update `mp-back/api.http` and the environment examples in the same change. |
| 2 | The `*.routes.js` routers, guards, and SQL and MongoDB models are placeholders. The cycle backend uses in-memory data, and `getAllCycles` and `getCycle` discard the results of `filter` and `find`. | Complete Google identity, role assignment, invitation acceptance, and group and branch isolation first. Verify the scope of list and detail responses and each write operation. |
| 3 | `AuthContext` starts with a simulated session, `authSlice` also declares session state, and Axios reads the token from `localStorage`. Google sign-in still needs an API integration. | Centralize the client session in `AuthContext` and coordinate the navbar, guards, Axios, and Redux cleanup on sign-out. Show in-app invitations and authorized account management in Profile. |
| 4 | Redux shares one loading state between the schedule list and detail views. Schedule lists lack a cycle key. The editor syncs activities to Redux after a debounce interval, and the detail page lacks HTTP save functionality. | Key queries by access scope and resource. Connect the explicit Save action after applying pending draft changes and checking resource capabilities. |
| 5 | `mp-back` has test files without runnable cases. Both packages still need a `test` script. | Set up the tools specified in `RULES.md` as part of the first application change that needs those tests. Run frontend lint and build checks when editing frontend code. |

## Backend · `mp-back`

- Keep `src/server.js` as the entry point used by the current scripts and `src/app.js` importable by Supertest. Put routes and middleware chains in `src/routes`, HTTP handling in `src/controllers`, reusable business rules in `src/services`, and persistence in `src/models`.
- Use `/api/v1` for the protected `users`, `cycles`, and `schedules` resources and `/auth/google` for public Google sign-in. When changing a route, verify its method, prefix, parameters, request body, response, and errors from the client that uses it. Preserve compatibility with existing consumers when changing the contract. [API contract](mp-back/RULES.md#http-contract)
- Authenticate with Google and resolve the current role assignment in PostgreSQL. For each protected cycle, program, activity or feedback operation, enforce the caller's group and branch scope and the permission for that specific action. Check the parent cycle for program and activity access. [Role matrix](mp-back/RULES.md#identity-and-permissions)
- Use PostgreSQL for profiles, role assignments, invitations, groups and branches, and MongoDB for cycles and programs with embedded activities. Apply the resolved scope at the data layer. If an official group number changes, plan how to keep existing documents associated with the correct group.
- Validate `req.params`, `req.query`, and `req.body` before reading or writing data. Use path or query parameters for `GET` requests. Restrict accepted types, sizes, and fields. Keep Helmet and configure payload limits, CORS origins, and rate limits for the environment and routes.
- In Express 5, let rejected promises returned by handlers reach the error middleware. Use `try/catch` and `next(error)` when recovering from or translating errors, or integrating callbacks. Use the status codes in the API contract and keep internal details out of responses. Exclude credentials and tokens from logs. [API contract](mp-back/RULES.md#http-contract)

## Frontend · `mp-front`

- Organize code by feature in `src/features/{auth,cycles,schedules,sandbox}`. Keep routes in `src/App.jsx`, shared infrastructure in `src/core`, and reusable components in `src/components`. Reuse `axiosClient` for API requests and set `VITE_API_URL` to the actual API URL and prefix. Treat `VITE_*` variables as public.
- Keep `/schedule` as a public sandbox with local state and export. For private routes, distinguish guests, signed-in accounts without an assignment, and users with an active role. Show role-management controls and invitations in Profile. The server enforces permissions and scope for each request. [Navigation](mp-front/RULES.md#session-and-navigation)
- Use functional components defined as arrow functions. For local form submissions, apply `useActionState` and read the pending state with `useFormStatus` in a descendant of the `<form>`. Use `use(AuthContext)` when adding React 19 components that consume the session. Use `useAppDispatch` and `useAppSelector` to work with Redux, including shared and derived data.
- Use `createSlice` and `createAsyncThunk` for cycles and schedules. Fetch data from the page or layout that shares it. Distinguish a valid empty result from a pending query or one that has yet to run. Use `condition` to deduplicate requests and check the query key or `requestId` before applying a response. Use `createSelector` for derived values that benefit from memoization. Invalidate related data on sign-out or when the session or group changes.
- Keep the activity draft in local state. Sync it with the schedule on blur or after 1000 ms of inactivity, and apply the latest draft when the user clicks Save. Submit only changes allowed by the resource capabilities. Retain the draft if saving fails. In optimistic updates, track the individual change so you can roll it back while preserving later edits.
- Use Tailwind 4 through its Vite plugin and `@import "tailwindcss"`. Write complete class names, use explicit maps for variants, and design mobile-first. Reserve `src/index.css` for the Tailwind entry point and necessary global styles. Render user input as text when building the print document for export.

## Change Verification

- Run `npm ci` in the package you are checking. In `mp-back`, use `npm run dev` or `npm start` to start the app. In `mp-front`, use `npm run dev`, `npm run lint`, and `npm run build`. Node 24 meets the Vite and ESLint requirements in the reviewed lockfiles.
- For each new application source file, add its companion test alongside it as specified in `RULES.md`. Use Jest and Supertest in the backend for the HTTP contract, validation, authentication, invitation acceptance, role changes, and group and branch isolation. Use Vitest and React Testing Library in the frontend for changed interactions, such as saving the latest draft or showing the correct session state. Use minimal test data and a smoke test if the full setup requires external databases.
- Keep the cyclomatic complexity of every new or modified method at 15 or below. Verify it with the applicable Sonar rule when available. If the Sonar result is unavailable, record the local check you were able to perform and report the limitation.
- Communicate with the user in Spanish. Write commit messages and pull request descriptions and comments in English. Suggest a commit message when delivering changes without a commit. When you create a commit, report its hash and summarize each included file separately.

## Technical References

- [Express error handling](https://expressjs.com/en/guide/error-handling.html)
- [React `useActionState`](https://react.dev/reference/react/useActionState) and [React DOM `useFormStatus`](https://react.dev/reference/react-dom/hooks/useFormStatus)
- [Redux Toolkit `createAsyncThunk`](https://redux-toolkit.js.org/api/createAsyncThunk)
- [Tailwind CSS class detection](https://tailwindcss.com/docs/detecting-classes-in-source-files) and [Vite environment variables](https://vite.dev/guide/env-and-mode)
