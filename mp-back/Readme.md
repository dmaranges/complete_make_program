# Make Program backend

Express 5 API in JavaScript ESM. Google is the only sign-in provider. PostgreSQL stores profiles, their single active role, zones, districts, groups, branches and invitations. MongoDB stores planning data and feedback. [Backend specification](RULES.md)

## Docker development

The root Compose stack starts PostgreSQL, MongoDB and Express, applies the SQL migration and uses the database service names for container connections. After startup, run `docker compose run --rm --no-deps backend npm run db:admin` from the root with `INITIAL_ADMIN_EMAIL` configured. [Shared Docker setup](../README.md#run-the-full-stack-with-docker)

## Local setup

From `mp-back`, install the locked dependencies with Node 24 and npm.

```sh
npm ci
```

Copy `.env.example` to `.env`. Set `DATABASE_URL` and `MONGODB_URI` for running PostgreSQL and MongoDB instances. Include the database name in the MongoDB URI. Set `GOOGLE_CLIENT_ID` to the OAuth web client's ID and set `JWT_SECRET` to a random value of at least 32 bytes. Use the same Google web client when obtaining an ID token. `INITIAL_ADMIN_EMAIL` identifies the Google account to provision as the first administrator.

```sh
npm run db:migrate
npm run db:admin
npm run dev
```

The API defaults to `http://localhost:3000`. `npm start` runs the same server without watch mode. `CORS_ORIGINS` accepts a comma-separated list of origins and defaults to `http://localhost:5173`. `JWT_EXPIRES_IN` accepts a number of seconds or a duration such as `1h`.

Optionally run `npm run db:seed` after migration to add two development zones and their districts, groups, branches, sample cycles and programs, a group leader assignment and a pending educator invitation. Set `SEED_GROUP_LEADER_EMAIL` and `SEED_EDUCATOR_EMAIL` to Google accounts if you want to exercise those roles with real sign-in. The default fixture emails use `example.test`.

## Scout group catalog and existing records

New groups require a district from the PostgreSQL catalog. For official data, populate `scout_zones` and `scout_districts` with confirmed entries and use stable UUIDs. The administrator can look up the district IDs with `GET /api/v1/admin/districts`.

When upgrading a database with existing groups, run `npm run db:migrate` to add the hierarchy and the foundation date. The migration preserves existing groups and reports when some still need a district. Find those groups in PostgreSQL with the following query.

```sql
SELECT group_number, group_name
FROM scout_groups
WHERE scout_district_id IS NULL
ORDER BY group_number;
```

Use a PostgreSQL session to load confirmed zones and districts and assign legacy groups. With the default Docker environment, connect from the repository root with `docker compose exec postgres psql -U postgres -d make_program`. Replace the placeholders with the confirmed values and reuse existing catalog IDs where applicable.

```sql
BEGIN;
INSERT INTO scout_zones (id, name)
VALUES ('<zone-uuid>', '<zone-display-name>');
INSERT INTO scout_districts (id, scout_zone_id, district_number)
VALUES ('<district-uuid>', '<zone-uuid>', <district-number>);
UPDATE scout_groups
SET scout_district_id = '<district-uuid>'
WHERE group_number = <group-number> AND scout_district_id IS NULL;
COMMIT;
```

After all groups have a district, rerun `npm run db:migrate` to enforce the required database column. With Compose, run `docker compose run --rm --no-deps backend npm run db:migrate` from the root while PostgreSQL is running. The API returns `null` for territorial details that are awaiting backfill. Group leaders can set or clear their group's foundation date separately.

## API workflow

- Send a Google ID token to `POST /auth/google` as `credential`. The API validates it and returns an application token and profile. Send the application token in `Authorization: Bearer …` to `/api/v1`.
- The administrator registers groups with an existing district and their branches, then designates a group leader by email or existing profile. The group leader can list their group's branch members, invite an educator or protagonist to a branch, or promote an existing educator of their group to branch leader.
- Users with a group assignment can read their group's details. Only a group leader can set or clear the foundation date in their own group.
- Accepting an eligible invitation to another group replaces the current assignment. An outgoing group leader needs another active leader in the origin group. If a branch leader signs in with the official email of the origin group, an administrator must update that group's official email before the transfer. [Transfer rules](RULES.md#group-transfers)
- A recipient signs in with Google, lists the invitations addressed to their account and accepts the intended invitation. A profile without a role can use its account and invitation endpoints.
- Cycle, program and feedback operations use the current role and scope from PostgreSQL. Program and activity scope comes from the parent cycle. A program update validates the activity changes and metadata permissions before saving.
- Cycles can define optional objectives, and programs can link their day goals to those objectives. The cycle usage endpoint counts saved programs for each objective. Program responses indicate whether their date falls outside the cycle range. [Objective and date rules](RULES.md#cycle-objectives-and-program-dates)
- Use the versioned routes for private resources. The in-memory prototype routers are unmounted. Group-number renames remain pending a coordinated migration for the planning data.

The request examples cover the identity and planning flow. [HTTP examples](api.http)

## Verification

Run `npm test` for the Jest and Supertest suite. The route tests use small database and identity-provider doubles. The schema and fixture commands are separate for development with the actual databases. [Backend verification](RULES.md#verification)
