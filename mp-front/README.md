# Make Program frontend

React 19 application built with Vite, React Router 6, Redux Toolkit 2, Tailwind CSS 4 and Axios. The frontend owns session presentation, profile management and the program editor. [Frontend specification](RULES.md)

## Docker development

Start the full stack or run `docker compose up --build frontend` from the repository root for the public sandbox. Compose supplies the browser API URL and the Google client ID from the root configuration. [Shared Docker setup](../README.md#run-the-full-stack-with-docker)

## Local development

Use Node 24 with npm. From `mp-front`, install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

At `http://localhost:5173/schedule`, you can create activities and export a draft without the backend. Use the language button next to the account control to switch between English and Spanish.

To use Google sign-in and the private screens, copy `.env.example` to `.env` in `mp-front`. Set `VITE_GOOGLE_CLIENT_ID` to the same Google OAuth web client ID as `GOOGLE_CLIENT_ID` in the backend. Add `http://localhost:5173` to the OAuth client's authorized JavaScript origins and to the backend's `CORS_ORIGINS`. Keep `VITE_API_URL=http://localhost:3000/api/v1` for the default backend port. Start Express with PostgreSQL and MongoDB and provision an initial administrator for role management. [Backend setup](../mp-back/Readme.md)

## Architecture and access

| Area | Responsibility |
| --- | --- |
| `src/main.jsx`, `src/App.jsx` | Set up providers and the responsive navigation. The protected planning routes refresh the active scope before displaying private data. |
| `src/core` | Holds the Google-backed session in memory, supplies the current bearer token to Axios, and guards private screens. A reload requires sign-in again. A `401` clears the session and private Redux data. A `403` appears on the affected screen. |
| `src/features/auth` | Signs in through Google Identity Services. Profile displays the active role and branch, invitations addressed to the account, and administrative or group management actions when permitted. |
| `src/features/cycles`, `src/features/schedules` | Use Redux for scoped API data. The editor saves the current local draft only on explicit submission. The API determines the read scope and checks each write. |
| `src/core/i18n`, `src/utils/pdfExporter.js` | Bundle the English and Spanish labels and generate PDFs locally for the sandbox and private programs. |

A signed-in account can accept invitations in **Profile**. Administrators can register scout groups and designate their leaders. Group leaders can invite educators and protagonists into branches in their group and directly promote an educator to branch leader. For the planning actions available to each role, see the permission matrix. [Backend roles](../mp-back/RULES.md#identity-and-permissions)

## Verification commands

- `npm run lint` checks the frontend source.
- `npm run build` creates the production bundle. `npm run preview` serves it locally.
- `npm test` runs the translation and sandbox unit checks and the Vitest interaction tests for Profile and program detail.
