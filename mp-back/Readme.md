# Make Program backend

Express 5 API in JavaScript ESM. The [backend specification](RULES.md) defines the API, authorization and persistence for the project base.

## Run the current prototype

Use Node 24 with npm. From `mp-back`, install the locked dependencies and start the development server.

```sh
npm ci
npm run dev
```

`npm start` runs the same entry point without watch mode. The server listens on `http://localhost:3000` by default and accepts `PORT` from the environment. To confirm the prototype is listening, run the `GET /cycles` example with its sample request body. [HTTP examples](api.http)

The current app mounts the in-memory cycle router at `/cycles` and reuses the book router as a placeholder at `/forum`, `/schedules` and `/users`. The versioned planning API, Google sign-in, authorization guards and database connections described below are pending implementation.

## Architecture

| Area | Responsibility |
| --- | --- |
| [`src/server.js`](src/server.js) | Entry point for `npm run dev` and `npm start`. Starts the HTTP listener. Base startup will also validate runtime configuration and initialize the required databases. |
| [`src/app.js`](src/app.js) | Composes Express middleware and routers and exports the app without opening a listener. This is the app Supertest will import. |
| [`src/routes`](src/routes) and [`src/middlewares`](src/middlewares) | Define HTTP routes, validate requests and apply authentication and authorization. The prototype uses `cycleRoutes.js` and `bookRoutes.js`. The domain routers named `*.routes.js` are placeholders for the base. |
| [`src/controllers`](src/controllers) and [`src/services`](src/services) | Translate HTTP input into domain operations and return results. The current cycle and book services keep their data in memory. |
| [`src/server/config`](src/server/config) and [`src/models`](src/models) | Contain placeholders for PostgreSQL and MongoDB configuration and models. The nested `src/server/server.js` is also a placeholder. |

## Base API and data flow

- Google sign-in will use `POST /auth/google`. Protected user, cycle and schedule resources will use `/api/v1`. The full route table is in the [HTTP contract](RULES.md#http-contract).
- For planning requests, authenticate the bearer token and load the user's active role assignment from PostgreSQL. Enforce group and branch scope and authorize activity changes, program changes and feedback independently. For programs and activities, verify the parent cycle. [Identity and permissions](RULES.md#identity-and-permissions)
- PostgreSQL will own identity, role assignments, invitations, groups and branches. MongoDB will own cycles and programs with embedded activities. The API passes the resolved authorization context between the two data layers. [Persistence](RULES.md#persistence)
- The planned development configuration includes `CORS_ORIGINS`, `DATABASE_URL`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `JWT_SECRET` and `JWT_EXPIRES_IN`. The base still needs a backend environment example, SQL migration and seed commands. [Application and local setup](RULES.md#application-and-local-setup)

## Verification

The current smoke check uses the prototype endpoints in [api.http](api.http). The route test files are placeholders and the package has no `npm test` script yet. The base will use Jest and Supertest for request validation, access control and the schedule save round trip. [Backend verification requirements](RULES.md#verification)
