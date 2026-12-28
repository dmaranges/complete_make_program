# Project rules

The project is split into two packages. Each package owns its specification.

| Specification | Scope |
| --- | --- |
| [Frontend](mp-front/RULES.md) | Routes, access guards, session state, UI, editing and local PDF export. |
| [Backend](mp-back/RULES.md) | HTTP contract, identity, permissions, persistence and local setup. |
| [Agent guide](agente.md) | Repository workflow, coding conventions and verification. |

## Shared baseline

- Use Node 24 and npm with each package's lockfile. Keep the API and UI independently runnable. The target development origins are `http://localhost:3000` for Express and `http://localhost:5173` for Vite.
- Start the frontend alone to verify the public `/schedule` sandbox. For the integrated base, configure Google sign-in and seed SQL and MongoDB, then verify login, onboarding, a group leader's approval decision, approved access to cycles and schedules, and a save-and-reload of an existing program. Verify a second group cannot read or write those resources.
- Add a neighboring test for each new application source file. Use Jest and Supertest for API behavior and Vitest and React Testing Library for frontend interactions. Keep fixtures small and use a smoke test for setup that would otherwise require live external services. Cover the affected application behavior with test doubles where practical.
- Write concise code comments and JSDoc in English. Reuse existing code where it fits and include the imports and configuration needed to run the result.

## Consistency review

| Finding in the original rules or current implementation | Resolution in the specifications |
| --- | --- |
| The route guard listed `/schedule` as private even though the sandbox and navbar made it public. | `/schedule` is public for every session state. Planning routes require approval and group access. |
| The approval flow used both `PENDING` and `PENDING_APPROVAL`. The leader could reject an applicant in the UI specification, but the API and SQL model only supported approval. | The flow consistently uses `PENDING_APPROVAL` before a decision, with explicit approve and reject outcomes and endpoints. The frontend distinguishes onboarding from a submitted application by group assignment. |
| Route prefixes, dev ports and wire shapes differed between the rules and the applications. | The backend specification owns the full HTTP paths and payloads. Both specs use the same dev origins. Cycle and schedule IDs have a single HTTP representation, and the editor uses `dayGoals` and the defined `Activity` fields. |
| Write permissions, cycle ownership and cross-group checks were underspecified. | The contract defines approved-group scope and leader writes for the base, with creator ownership for deletion. Educator grant storage and management remain to be specified. |
| SQL engine, runtime configuration, seed data and a runnable test workflow were unspecified. | The base uses PostgreSQL and MongoDB, documents the intended environment and initial scripts, and identifies the fixture data needed for the private flow. |

The revised specifications are sufficient to scaffold both packages or migrate the current prototypes to the base described above. The repository still needs implementation work for OAuth, persistence, authorization, the versioned API and runnable test scripts. See each package's remaining product decisions for features beyond that base.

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
