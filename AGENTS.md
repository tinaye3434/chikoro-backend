# AGENTS.md — school-management-system

Orientation for AI agents (and humans) working in this repo. Read this file first, then the
`specs/` files it points to. `specs/` holds the contract; this file is only the map.

Last verified: 2026-12-08

## What is in this repo

| Path | What it is |
| --- | --- |
| `pom.xml`, `src/main/java/com/schoolmanagementsystem/**` | Spring Boot 4.1 REST API, Java 25, JPA + MariaDB, Flyway-owned schema. Serves `/api/**` on port 8080. |
| `src/main/resources/db/migration/*.sql` | The only place schema changes are made (`V1__initial_schema.sql` today). |
| `src/test/java/**`, `src/test/resources/application.properties` | Integration tests on in-memory H2 with Flyway + Hibernate `validate`. |
| `frontend/` | React 19 + TypeScript + Vite 8 SPA (TanStack Router + TanStack Query, Tailwind v4, shadcn/ui). Dev server on 5173, proxies `/api` to 8080. |
| `specs/` | Written contract for both sides. Update in the same change as the code. |
| `README.md` | Human-facing entry point: what the system does, how to run it, the API on one page. |
| `CHANGELOG.md` | Dated, human-facing history. One line per change under `[Unreleased]`; specs stay current-state. |
| `ROADMAP.md` | Phase-by-phase plan and progress. Tick the box you closed in the same commit. |
| `HELP.md` | Local Spring help notes. Git-ignored — never put anything durable here. |

## Commands

| Task | Command |
| --- | --- |
| Backend tests (H2, no external DB needed) | `mvn -B test` |
| Run backend | `mvn spring-boot:run` (needs local MariaDB database `school_management_system`; no `spring-boot-devtools`, so **restart it after backend changes** — a stale process answers new routes with `500`). It starts the `dev` profile, which seeds the local super administrator `superadmin` / `Superadmin@123` while no active admin exists, so you can sign in at once; a packaged jar has no profile and needs `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD` |
| Frontend dev server | `cd frontend` then `npm run dev` |
| Frontend gates | `cd frontend` then `npm run lint` / `npm run format:check` / `npm run test` / `npm run build` / `npm run knip` |
| OpenAPI UI (backend running) | http://localhost:8080/swagger-ui.html · JSON at `/v3/api-docs` |

## Spec read order

| You need to know | Read |
| --- | --- |
| Response envelope, paging/sort/filter rules, errors, enums | `specs/10-api-contract.md` |
| Exact `fields` keys and create/update payloads per resource | `specs/11-resource-fields.md` |
| Backend layering, base classes, how to add a resource | `specs/20-backend-architecture.md` |
| Schema conventions and Flyway rules | `specs/21-database-and-migrations.md` |
| Frontend folders, routing, URL state, queries, forms, lint | `specs/30-frontend-architecture.md` |
| "I changed the backend — what do I touch in the UI?" | `specs/31-frontend-backend-sync.md` |
| Definition of done / what tests to add | `specs/40-testing-and-quality.md` |
| Step-by-step recipes | `specs/playbooks/add-backend-resource.md`, `add-frontend-module.md`, `change-schema.md` |
| What is done, what is next, what is undecided | `ROADMAP.md` |

## Hard rules

1. Flyway owns the schema. Add `V2__...sql` (etc.); never edit an applied migration; keep
   `spring.jpa.hibernate.ddl-auto=validate`.
2. Every REST response is `ResourceResponse` (`id`, `resource`, `fields`, `audit`) unless the
   spec says otherwise. The exceptions are `InvoiceResponse` on `/api/invoices` and
   `AuthUserResponse` (`{id, username, role}`) on `/api/auth/**` — see `specs/10-api-contract.md`.
3. `DELETE` is a soft delete (`active = false`) and returns `204`. All reads filter `active = true`.
4. `sort` is an allow-list per resource: `Controller.sortableFields()`. Adding a sortable field
   means updating `<MODULE>_SORT_FIELDS` in `features/<module>/search.ts` as well
   (`specs/31-frontend-backend-sync.md`).
5. Passwords are write-only (`UserRequest.password`), BCrypt-hashed on the server, and never
   appear in any response.
6. Frontend: `console.*` is a lint error, `import type` is mandatory, `src/components/ui/**` is
   generated (do not hand-edit), and table/search state lives in the URL, not in `useState`.
   Navigation is registered **once** in `components/layout/data/sidebar-data.ts` (`moduleGroups` +
   `navByGroup`); the sidebar, command palette, launcher and dashboards all read it, so never restate
   a module list or a group URL in a component.
7. Run the gates listed in `specs/40-testing-and-quality.md` before calling a task done.
8. If you change behaviour, change the matching spec in the same edit.
9. Every behaviour change gets a `CHANGELOG.md` line under `[Unreleased]` (grouped, short SHA at
   the end). Never rewrite a dated section.
10. Auth is enforced centrally in `security/SecurityConfig.java`: a session cookie is required
    everywhere except `POST /api/auth/login`, `GET /api/auth/csrf`, the docs and `/error`; every write
    on a resource path plus `/api/users/**` and `/api/roles/**` is `ADMIN` only (`GET /api/auth/me`
    and `POST /api/auth/logout` need nothing more than a session, whatever the role); unsafe methods
    also need the `X-XSRF-TOKEN` header echoing the `XSRF-TOKEN` cookie. Contract:
    `specs/10-api-contract.md` §7. Do not add per-endpoint security annotations or a second chain.
11. Never commit a credential or a default password for a deployed environment. The first
    administrator is created only from `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD`
    (`security/RolesBootstrap`). The one exception is the local-only `dev` profile
    (`application-dev.properties`, activated by `mvn spring-boot:run`), whose `superadmin` seed must
    never be reachable from a packaged jar — do not add a profile default anywhere else.

## Current status (2026-12-08)

- Backend: 21 resources exposed, all CRUD + filters, plus `/api/auth/{login,me,logout,csrf}`;
  session-cookie auth with CSRF and `ADMIN` gates on every write (`security/`, contract in
  `specs/10-api-contract.md` §7); 29 tests green (`mvn -B test`), including
  `SecurityWorkflowTests`, `BootstrapAdminWorkflowTests` (the `dev` profile seed) and the
  `ApiExceptionHandler` catch-all that keeps the error envelope for every failure.
- Frontend: `/` is the group launcher (`LauncherLayout`, no sidebar); every page lives under one of
  four group prefixes — `/academics/*`, `/people/*`, `/finance/*`, `/system/*` — and each group owns a
  `GroupLayout` sidebar, a dashboard (`features/dashboard/groups/`) and a `$module` catch-all that
  serves `ComingSoonPage` **inside** that shell. Implemented modules: `/academics/schools`,
  `/academics/programmes`, `/academics/courses` (+ `/academics/courses/offerings`),
  `/academics/academic-years` (+ `/academics/academic-years/terms`), `/academics/classes`
  (+ `/academics/classes/class-years`), `/people/students`, `/people/lecturers`,
  `/people/enrollments`, `/people/attendance` (+ `/people/attendance/records`),
  `/people/results` (+ `/people/results/annual-exams`), `/finance/fees`
  (+ `/finance/fees/structures`), `/finance/invoices`, `/finance/payments` and
  `/system/users-and-roles` (+ `/system/users-and-roles/roles`); settings live at
  `/system/settings/*`. Every sidebar entry is now a real screen — only `/system/help-center` still
  renders `ComingSoonPage` through the `$module` catch-all. `/people/students` stays the richer
  reference (faceted filter, option lists), `/academics/schools` the plain one,
  `/finance/invoices` the reference for a flat-response row with a nested line-item editor
  (`useFieldArray`, `RecordDetailsDialog`'s `children` slot) and `/finance/payments` the reference for a
  **bare parent id** (`listInvoiceOptions()`, a synthesised facet chip) plus a write that recalculates
  another resource (`alsoInvalidate: [['invoices']]`, decision D7) and a cross-module drill-down
  (`invoicePaymentsSearch()`). `/system/users-and-roles` is the reference for a **write-only field**
  (`api/users.ts` types `password` as optional, the edit form never pre-fills it) and for a mutation
  outside the CRUD save (`POST /api/users/{id}/password`, its own `ResetPasswordDialog`). Every URL
  and group is registered once in `components/layout/data/sidebar-data.ts`.
  A two-resource entry uses sibling routes plus `components/crud/module-tabs.tsx` (see the
  *Two-resource modules* section of `specs/30`).
- Frontend auth: `/sign-in` (`routes/(auth)/sign-in.tsx` + `features/auth/`) signs in through
  `GET /api/auth/csrf` then `POST /api/auth/login`, and `routes/_authenticated/route.tsx` guards every
  screen — `/` included — with the `GET /api/auth/me` probe, so an anonymous visitor lands on
  `/sign-in?redirect=<url>`; logout is in the account menu both shells mount. The shell is role-aware:
  `visibleNavGroups(groupId, role)` filters the sidebar and the command palette from the one registry,
  `useCanWrite()` + `PageHeading` + `<AdminOnly>` hide every write affordance from non-`ADMIN` roles.
  Row-level scoping is still open (T1).
- Known log noise on boot (harmless): Flyway "MariaDB 12.x is newer than verified 11.x" and
  `Unknown system variable 'WSREP_ON'`.
