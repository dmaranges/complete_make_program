# Project rules

The project is split into two packages. Each package owns its specification.

| Specification | Scope |
| --- | --- |
| [Frontend](mp-front/RULES.md) | Routes, access guards, session state, UI, editing and local PDF export. |
| [Backend](mp-back/RULES.md) | HTTP contract, identity, permissions, persistence and local setup. |
| [Agent guide](agente.md) | Repository workflow, coding conventions and verification. |

## Shared baseline

- Use Node 24 and npm with each package's lockfile. Keep the API and UI independently runnable. The target development origins are `http://localhost:3000` for Express and `http://localhost:5173` for Vite.
- Keep the shared Docker development environment in the root `compose.yaml` and each application image in its package. Support the full stack, the databases alone and the public frontend alone. Bind published development ports to loopback and keep database data in named volumes. [Docker setup](README.md#run-the-full-stack-with-docker)
- Start the frontend alone to verify the public `/schedule` sandbox. For the integrated base, configure Google sign-in and seed SQL and MongoDB. Verify all five roles, invitation acceptance by the intended account, activity changes and group leader feedback. Verify isolation across groups and between branches of the same group.
- Add a neighboring test for each new application source file. Use Jest and Supertest for API behavior and Vitest and React Testing Library for frontend interactions. Keep fixtures small and use a smoke test for setup that would otherwise require live external services. Cover the affected application behavior with test doubles where practical.
- Write concise code comments and JSDoc in English. Reuse existing code where it fits and include the imports and configuration needed to run the result.

## Consistency review

| Finding in the original rules or current implementation | Resolution in the specifications |
| --- | --- |
| The route guard listed `/schedule` as private even though the sandbox and navbar made it public. | `/schedule` is public for every session state. Planning routes require a Google session and an active planning assignment. |
| The approval flow used inconsistent states and tied group access to the user profile. | The specification separates the Google profile from scoped role assignments. Group leader invitations grant access after acceptance by the invited account. |
| Route prefixes, dev ports and wire shapes differed between the rules and the applications. | The backend specification owns the full HTTP paths and payloads. Both specs use the same dev origins. Cycle and schedule IDs have a single HTTP representation, and the editor uses `dayGoals` and the defined `Activity` fields. |
| Write permissions, cycle ownership and cross-group checks were underspecified. | The role matrix defines application, group and branch scopes and grants cycle, program, activity and feedback operations independently. |
| SQL engine, runtime configuration, seed data and a runnable test workflow were unspecified. | The base uses PostgreSQL and MongoDB, documents the intended environment and initial scripts, and identifies the fixture data needed for the private flow. |

The frontend uses the backend contract for Google sign-in, profile management, invitations and group- and branch-scoped planning. Apply the remaining product decisions recorded in the package specifications when extending those operations.

## Specification maintenance

When adding, changing, moving or removing a specification, update the affected package specification and this file in the same change. Add a brief entry to the change log below, with links to the affected specifications. When an API or behavior change affects both packages, update both documents and verify that their contracts agree. Update shared rules here when the cross-package requirement itself changes.

When a change affects local setup, available commands or architecture, update the corresponding README. Label planned commands and components until they are available in the package.

### Specification change log

- Split frontend and backend rules, resolved the public sandbox and approval inconsistencies, defined the shared data and API contract, and documented what the base supports. [Frontend](mp-front/RULES.md) · [Backend](mp-back/RULES.md)
- Reconciled the README architecture and startup instructions with the current entry points, then cross-linked each README with its package specification. [Frontend README](mp-front/README.md) · [Backend README](mp-back/Readme.md)
- Defined the responsive primary navigation for activities, program cycles, protagonist members and the session account control. [Frontend navigation](mp-front/RULES.md#global-navigation)
- Defined the four-column activity grid and the Add Activity empty state for the public sandbox. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid)
- Defined local activity editing, detailed PDF export and a bundled English and Spanish catalog. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid) · [Global navigation](mp-front/RULES.md#global-navigation)
- Defined Educational, Itinerary and Group Activity types and the participating branch catalog for the public sandbox. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid)
- Defined ascending start-time order for sandbox activities in the grid and PDF. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid)
- Required a responsible person when creating or editing any sandbox activity type. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid)
- Added an activity date and emphasis above the sandbox grid, and placed day goals after the timetable in the PDF. [Sandbox activity grid](mp-front/RULES.md#public-sandbox-activity-grid)
- Defined Google-only sign-in, one active role per account, scoped planning permissions, in-app invitation acceptance, direct leader designations and group leader feedback. [Backend roles](mp-back/RULES.md#identity-and-permissions) · [Frontend profile and invitations](mp-front/RULES.md#profile-invitations-and-role-management)
- Implemented the backend access contract for Google sign-in, in-app invitations, role assignments and scoped planning. [Backend HTTP contract](mp-back/RULES.md#http-contract)
- Connected frontend Google sign-in, Profile, invitations, and planning actions to the scoped API contract. [Frontend session and navigation](mp-front/RULES.md#session-and-navigation) · [Frontend profile and invitation management](mp-front/RULES.md#profile-invitations-and-role-management)
- Added a shared Docker Compose environment, development images for both packages and initialization for the PostgreSQL and MongoDB application users. [Docker setup](README.md#run-the-full-stack-with-docker)
- Specified the zone, district and scout group hierarchy, the nullable foundation date and the Profile permissions for reading group details or updating the date. [Backend group hierarchy](mp-back/RULES.md#scout-group-hierarchy-and-profile-data) · [Frontend group details](mp-front/RULES.md#scout-group-details)
- Implemented the territorial hierarchy, the legacy district backfill workflow and the backend group details and foundation-date endpoints. [Backend API](mp-back/RULES.md#http-contract) · [Backfill workflow](mp-back/Readme.md#scout-group-catalog-and-existing-records)
- Connected scout group details and foundation-date editing in Profile, and defined single-assignment transfers, leadership continuity and the administrator's official email updates. [Backend transfers](mp-back/RULES.md#group-transfers) · [Frontend profile](mp-front/RULES.md#profile-invitations-and-role-management)
- Defined the audience requirements and optional per-user API key configuration for future activity generation. [Backend credential requirements](mp-back/RULES.md#optional-ai-credentials) · [Frontend AI settings](mp-front/RULES.md#optional-ai-settings)
- Localized the message for a cycle that cannot be deleted while it has associated programs. [Frontend planning rules](mp-front/RULES.md#schedule-detail-and-editor) · [Cycle checklist](docs/ciclos-de-programa-todo.md#todo-de-implementación)
- Defined optional cycle objectives, program goal suggestions and usage tracking, and warnings for program dates outside the cycle range. [Backend rules](mp-back/RULES.md#cycle-objectives-and-program-dates) · [Frontend behavior](mp-front/RULES.md#cycle-objectives-and-program-dates)
- Defined per-activity version checks, draft preservation during editing conflicts, and one feedback thread per program that is removed when the program is deleted. [Save contract](mp-back/RULES.md#concurrent-activity-editing) · [Feedback ownership](mp-back/RULES.md#program-feedback-ownership)
- Implemented the backend cycle objectives, goal links, objective usage and out-of-range date indicator. [Backend objectives and dates](mp-back/RULES.md#cycle-objectives-and-program-dates)
- Added optional program links in the private editor and public sandbox, with clickable PDF links and size-limited image previews. [Frontend links and PDF](mp-front/RULES.md#program-links-and-pdf) · [Backend link contract](mp-back/RULES.md#api-fields-and-validation)
