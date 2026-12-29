# Make Program

Make Program uses a React frontend, an Express API, PostgreSQL for identity and permissions, and MongoDB for cycles, programs and feedback. [Frontend](mp-front/README.md) · [Backend](mp-back/Readme.md)

## Run the full stack with Docker

Use Docker Desktop in Linux container mode or Docker Engine with Compose v2.23 or later. Run the commands from the repository root.

1. Copy the root environment template.

   ```powershell
   Copy-Item .env.example .env
   ```

2. Set `GOOGLE_CLIENT_ID` to your Google OAuth web client ID. Add `http://localhost:5173` to the client's authorized JavaScript origins and add your Google account to the test users if your OAuth app requires it. Set `INITIAL_ADMIN_EMAIL` to the Google account you want to provision.

3. Generate a value for `JWT_SECRET` and paste it into the root `.env`.

   ```powershell
   docker run --rm node:24-bookworm-slim node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

4. Build and start the stack. Compose waits for both databases and applies the PostgreSQL schema before starting Express. Provision the administrator after the stack is ready.

   ```powershell
   docker compose up --build --wait
   docker compose run --rm --no-deps backend npm run db:admin
   ```

5. Open [the sign-in page](http://localhost:5173/login) and use the administrator's Google account.

| Service | Address from the host | Address inside Compose |
| --- | --- | --- |
| Frontend | `http://localhost:5173` | `frontend:5173` |
| API | `http://localhost:3000/api/v1` | `backend:3000` |
| PostgreSQL | `localhost:5432` | `postgres:5432` |
| MongoDB | `localhost:27017` | `mongo:27017` |

All published ports bind to the host loopback interface. If you change `FRONTEND_PORT`, add the new browser origin to the Google OAuth client. Compose uses the chosen frontend port for CORS and the chosen backend port for the browser's API URL.

Both databases create a `make_program` application user on first initialization. PostgreSQL gives it ownership of the application database and MongoDB grants it read and write access to that database. The template credentials are for local development. Use URL-safe characters in the application passwords because Compose inserts them into the database URLs. To rotate credentials for an existing volume, update the database users and the root `.env` together.

## Develop and manage the stack

- Run `docker compose logs -f backend frontend` to follow application logs.
- Run `docker compose up --watch` for live development. Compose syncs frontend edits and backend source changes, and rebuilds the corresponding image when a package manifest or lockfile changes. Changes under `mp-back/db` restart the backend to reapply the migration.
- Run `docker compose down` to stop the stack and keep both database volumes.

To load sample groups, programs and role assignments, set the optional seed emails in the root `.env` and run `docker compose run --rm --no-deps backend npm run db:seed` after the first startup.

## Run only the services you need

### Databases in Docker and applications with local Node

```powershell
docker compose up --wait postgres mongo
```

Use the package-level environment files and the regular Node commands in each package README. With the default Compose ports and credentials, these are the two backend connection strings.

```dotenv
DATABASE_URL=postgresql://make_program:make_program_pg_dev@127.0.0.1:5432/make_program
MONGODB_URI=mongodb://make_program:make_program_mongo_dev@127.0.0.1:27017/make_program?authSource=make_program
```

Set them in `mp-back/.env`, run the backend migration and start both packages from their respective directories. [Backend setup](mp-back/Readme.md#local-setup) · [Frontend setup](mp-front/README.md#local-development)

### Frontend sandbox only

```powershell
docker compose up --build frontend
```

Open [the public sandbox](http://localhost:5173/schedule). This mode works independently of the database services, the API and Google OAuth.

## Reuse in GitHub Actions

Each Dockerfile installs the package's locked dependencies, including the development tools used for checks. A workflow can build either image and override its command for its checks. For database integration, start `postgres` and `mongo` with Compose and use the backend image for migration and the check command. Give each job isolated volumes and configure OAuth credentials only for workflows that exercise real Google sign-in. The same database services can also be used with a runner's Node installation.
