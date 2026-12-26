# Make Program frontend

React 19 application built with Vite, React Router 6, Redux Toolkit 2, Tailwind CSS 4 and Axios. The [frontend specification](RULES.md) defines navigation, session behavior and the schedule editor for the project base.

## Run the current prototype

Use Node 24 with npm. From `mp-front`, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and visit `/schedule` to build a draft, edit an activity's details and export the program through the browser's print dialog. Use the language button next to the account control to switch between English and Spanish. The sandbox works without the backend. The package also provides `npm run lint`, `npm run build` and `npm run preview`.

The cycle and schedule screens currently make API reads. The checked-in [environment example](.env.example) and Axios fallback use `http://localhost:5000/api/v1`, while the checked-in backend starts at `http://localhost:3000` and serves prototype routes. The private flow requires the base API described in the [backend specification](../mp-back/RULES.md#http-contract).

## Architecture

| Area | Responsibility |
| --- | --- |
| [`src/main.jsx`](src/main.jsx) and [`src/App.jsx`](src/App.jsx) | The entry point mounts Redux and `AuthProvider`. `App.jsx` owns the browser router, global navbar and route guards. |
| [`src/core`](src/core) | Shared Axios client, auth context and guards. The current context starts with a simulated session, and Axios reads its bearer token from browser storage. The base will use the in-memory context session as the source for both. |
| [`src/core/i18n`](src/core/i18n) | English and Spanish labels bundled with the frontend. `App.jsx` holds the language preference and remembers it in browser storage. |
| [`src/store`](src/store) and [`src/features`](src/features) | Configure Redux Toolkit and organize features by domain. Use `useAppDispatch` and `useAppSelector` to access shared API data. The existing `authSlice` is part of the prototype. In the base, Redux stores cycle and schedule data while `AuthContext` owns the active session. |
| [`src/components`](src/components) and [`src/index.css`](src/index.css) | Shared UI, including `NavBar.jsx`, and the Tailwind CSS entry point. |
| [`src/utils/pdfExporter.js`](src/utils/pdfExporter.js) | Browser print export used by the current sandbox. The base extends local PDF export to the schedule list and detail screens. |

## Base navigation and data flow

- `/schedule` stays public and local for all session states. Google sign-in, onboarding, `/approval` and the leader's `/users/pending` view are part of the base. The prototype login screen and guards exist, while Google sign-in and the approval views still need integration. [Session and navigation](RULES.md#session-and-navigation)
- Approved group members access `/cycles` and its schedule routes. The backend enforces group ownership and write permissions. The UI uses the returned `canWrite` value to enable editing. [Session and navigation](RULES.md#session-and-navigation)
- The editor currently synchronizes activity changes to Redux locally. The base will keep each active draft local while typing and issue `PUT /api/v1/schedules/:id` only when the user selects Save. [Schedule detail and editor](RULES.md#schedule-detail-and-editor)
- The base uses Vite at `http://localhost:5173`, `VITE_API_URL=http://localhost:3000/api/v1` and a public `VITE_GOOGLE_CLIENT_ID` matching the backend. Send Google sign-in to `POST /auth/google` at the API origin. [Application and local setup](RULES.md#application-and-local-setup)

## Verification

For the prototype, use lint and build and exercise `/schedule` in the browser. Check the translation catalog with `node --test src/core/i18n/translations.test.js`. The package has no `npm test` script yet. The base will use Vitest and React Testing Library for route guards, approval, schedule editing and the local sandbox. [Frontend verification requirements](RULES.md#state-styling-and-verification)
