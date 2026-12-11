# AGENTS.md — school-management-system

Orientation for AI agents (and humans) working in this repo. Read this file first, then the
`specs/` files it points to. `specs/` holds the contract; this file is only the map.

Last verified: 2026-12-11

## What is in this repo

| Path | What it is |
| --- | --- |
| `pom.xml`, `src/main/java/com/schoolmanagementsystem/**` | Spring Boot 4.1 REST API, Java 25, JPA + MariaDB, Flyway-owned schema. Serves `/api/**` on port 8080. |
| `src/main/resources/db/migration/*.sql` | The only place schema changes are made (`V1` baseline, `V2` zones and user scope, `V3` national calendar and price list). |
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
| Run backend | `mvn spring-boot:run` (needs local MariaDB database `school_management_system`; no `spring-boot-devtools`, so **restart it after backend changes** — a stale process answers new routes with `500`). It starts the `dev` profile, which seeds the local super administrator `superadmin` / `Superadmin@123` while no active admin exists plus one login per role (`nationaladmin`, `zonaladmin`, `schooladmin`, `lecturer1`, `classrep1`, `student1` — the national one on no zone, the rest on a seeded `Demo Zone` / `Demo Campus`), so you can try every column of the writer matrix at once; a packaged jar has no profile and needs `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD` |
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

1. Flyway owns the schema. Add `V5__...sql` (etc.); never edit an applied migration; keep
   `spring.jpa.hibernate.ddl-auto=validate`.
2. Every REST response is `ResourceResponse` (`id`, `resource`, `fields`, `audit`) unless the
   spec says otherwise. The exceptions are `InvoiceResponse` on `/api/invoices`, `AuthUserResponse`
   (`{id, username, role}`) on `/api/auth/**`, `ImportCatalog`/`ImportReport` on `/api/imports/**` and
   `BulkInvoiceReport` on `POST /api/invoices/bulk` — see `specs/10-api-contract.md` §1, §7, §8 and §9.
3. `DELETE` is a soft delete (`active = false`) and returns `204`. All reads filter `active = true`.
4. `sort` is an allow-list per resource: `Controller.sortableFields()`. Adding a sortable field
   means updating `<MODULE>_SORT_FIELDS` in `features/<module>/search.ts` as well
   (`specs/31-frontend-backend-sync.md`).
5. Passwords are write-only (`UserRequest.password`), BCrypt-hashed on the server, and never
   appear in any response.
6. Frontend: `console.*` is a lint error, `import type` is mandatory, `src/components/ui/**` is
   generated (do not hand-edit), and table/search state lives in the URL, not in `useState`.
   Navigation is registered **once** in `components/layout/data/sidebar-data.ts` (`moduleGroups` +
   `navByGroup`, with a `roles` array per entry); the one sidebar, the command palette, the home
   dashboard and the group dashboards all read it, so never restate a module list or a group URL in a
   component.
7. Run the gates listed in `specs/40-testing-and-quality.md` before calling a task done.
8. If you change behaviour, change the matching spec in the same edit.
9. Every behaviour change gets a `CHANGELOG.md` line under `[Unreleased]` (grouped, short SHA at
   the end). Never rewrite a dated section.
10. Auth is enforced centrally in `security/SecurityConfig.java`: a session cookie is required
    everywhere except `POST /api/auth/login`, `GET /api/auth/csrf`, the docs and `/error`; reads are
    open to every signed-in role and each resource has exactly one writer column — `/api/roles/**` is
    `SUPER_ADMIN` alone, the national catalogue (`/api/zones/**`, academic years, terms, programmes,
    courses, fee types, fee structures) is `SUPER_ADMIN` or `NATIONAL_ADMIN`, `/api/schools/**` is
    `SUPER_ADMIN` or `ZONAL_ADMIN`, the people and the money of a school (classes, class years,
    offerings, students, staff, enrollments, invoices, payments) are `SUPER_ADMIN` or
    `SCHOOL_ADMIN`, `/api/attendance-sessions/**` is those two plus `LECTURER`,
    `/api/attendance-records/**` those three plus `CLASS_REP`, and the marks
    (`/api/coursework-results/**`, `/api/annual-exam-results/**`) are `SUPER_ADMIN` or `LECTURER` — the
    school office has no override. `/api/users/**` is delegated (super → everything but another super,
    national → zonal and below, zonal → school-level, school → lecturer/class-rep/student, enforced by
    `UserService`) and any other write is refused. Row-level scoping is not enforced yet either (T1c),
    with one exception: `POST /api/invoices/bulk` takes its campus from the session
    (`InvoiceBillingService.campus`), so a school office bills its own school and naming another is a
    `403`.
    `GET /api/auth/me` and `POST /api/auth/logout` need nothing more than a session, whatever the role;
    unsafe methods also need the `X-XSRF-TOKEN` header echoing the `XSRF-TOKEN` cookie. Contract:
    `specs/10-api-contract.md` §7. The columns are the constants of `enums/WriteArea.java` and every
    rule is `hasAnyRole(writers(WriteArea.X))` read from `RoleEnum.mayWrite` (the super administrator
    is in each of them), so a new area means the enum constant, its writer in `RoleEnum` and its §7 row —
    never a role list in the chain. Do not add per-endpoint security annotations or a second chain.
11. Never commit a credential or a default password for a deployed environment. The first
    administrator is created only from `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD`
    (`security/RolesBootstrap`). The one exception is the local-only `dev` profile
    (`application-dev.properties`, activated by `mvn spring-boot:run`), whose `superadmin` seed must
    never be reachable from a packaged jar — do not add a profile default anywhere else.

## Current status (2026-12-11)

- Backend: 22 resources exposed (`staff` is the newest, decision D20: `lecturers` renamed and given a
  `type`), all CRUD + filters, plus
  `/api/auth/{login,me,logout,csrf}`, `/api/imports` (catalog + row-wise dry run/commit of a pasted
  spreadsheet) and `POST /api/invoices/bulk` (a billing run: roster resolved server-side on the caller's
  own campus, dry run, one `InvoiceService.create` per student, per-student report); session-cookie auth
  with CSRF and the seven-role writer matrix in `SecurityConfig` (`security/`, columns in
  `enums/WriteArea.java`, contract in `specs/10-api-contract.md` §7); bulk import in §8, billing run in
  §9. 74 tests green (`mvn -B test`), including `RolePermissionTests` (each `WriteArea` has a writer,
  the super administrator fills all ten, `permissions()` matches `mayWrite`) and `SecurityWorkflowTests`
  (every column of the matrix, proved with an empty body: `400` for an allowed role, `403` for a
  refused one, the whole top row for the super administrator, plus delegated provisioning),
  `BootstrapAdminWorkflowTests` (the `dev` profile seed: one login per role, all seven, the national
  office carrying no zone and no school), `ImportWorkflowTests` (dry run writes nothing, a commit keeps
  the good rows, references resolve by name, a `staff` row is a lecturer with a lecturer account),
  `BackendWorkflowTests` (the `staffType` facet and the rule that only a `LECTURER` may teach),
  `BulkBillingWorkflowTests` (a dry run writes nothing, a commit bills at the price-list amount, a re-run
  is `SKIPPED`, a missing price is one `400`, the campus from the session: its own without naming it, a
  `403` on another, a `FAILED` row on another campus's student, the school-office matrix) and the
  `ApiExceptionHandler` catch-all that keeps the error envelope for every failure.
- Frontend: every screen renders inside **one shell** — `components/layout/dashboard-layout.tsx`,
  mounted by `routes/_authenticated/route.tsx` (decision D18) — so `/` (`features/dashboard/home.tsx`,
  one card per group the role can reach), the four group dashboards and every module share the same
  vertical sidebar. Every page lives under one of four group prefixes — `/academics/*`, `/people/*`,
  `/finance/*`, `/system/*` — and each group owns a dashboard (`features/dashboard/groups/`) plus a
  `$module` catch-all that serves `ComingSoonPage` **inside** that shell. Implemented modules:
  `/academics/zones`, `/academics/schools`,
  `/academics/programmes`, `/academics/courses` (+ `/academics/courses/offerings`),
  `/academics/academic-years` (+ `/academics/academic-years/terms`), `/academics/classes`
  (+ `/academics/classes/class-years`), `/people/students`, `/people/staff`,
  `/people/enrollments`, `/people/attendance` (+ `/people/attendance/records`),
  `/people/results` (+ `/people/results/annual-exams`), `/finance/fees`
  (+ `/finance/fees/structures`), `/finance/invoices` (+ `/finance/invoices/billing`),
  `/finance/payments`, `/system/users-and-roles`
  (+ `/system/users-and-roles/roles`) and `/system/imports` (bulk CSV import, no table); settings live
  at `/system/settings/*`. Every sidebar entry is now a real screen — only `/system/help-center` still
  renders `ComingSoonPage` through the `$module` catch-all. `/people/students` stays the richer
  reference (faceted filter, option lists), `/people/staff` the one for a **discriminator** (a required
  `type` select and a `Type` facet over one campus table, D20), `/academics/schools`/`programmes` the
  plain ones, `/academics/zones` the simplest national one (no filter, `alsoInvalidate: [['schools']]`),
  and
  `/academics/academic-years` + `/finance/fees/structures` the **national** ones — no school column and
  no filter at all, because the calendar and the price list are the same for every campus (D13),
  `/finance/invoices` the reference for a flat-response row with a nested line-item editor
  (`useFieldArray`, `RecordDetailsDialog`'s `children` slot) and `/finance/payments` the reference for a
  **bare parent id** (`listInvoiceOptions()`, a synthesised facet chip) plus a write that recalculates
  another resource (`alsoInvalidate: [['invoices']]`, decision D7) and a cross-module drill-down
  (`invoicePaymentsSearch()`). `/system/users-and-roles` is the reference for a **write-only field**
  (`api/users.ts` types `password` as optional, the edit form never pre-fills it) and for a mutation
  outside the CRUD save (`POST /api/users/{id}/password`, its own `ResetPasswordDialog`).
  `/system/imports` is the reference for a screen that is **not** a paged list (the file is parsed in
  the browser, dry run → commit share one mutation, no URL state; `specs/30` *Bulk import*) and
  `/finance/invoices/billing` the one for a **run** over a server-resolved roster (`/api/invoices/bulk`,
  `specs/30` *Billing run*): the selection lives in the URL, the campus comes from `GET /api/auth/me` (a
  read-only line for a school office, a `Select` only for an office without one), the fee lines and the
  report stay on the page, and `['invoices']` is invalidated after a commit. Every URL
  and group is registered once in `components/layout/data/sidebar-data.ts`.
  A two-resource entry uses sibling routes plus `components/crud/module-tabs.tsx` (see the
  *Two-resource modules* section of `specs/30`); `/finance/invoices` has three (list, billing run).
- Frontend auth: `/sign-in` (`routes/(auth)/sign-in.tsx` + `features/auth/`) signs in through
  `GET /api/auth/csrf` then `POST /api/auth/login`, and `routes/_authenticated/route.tsx` guards every
  screen — `/` included — with the `GET /api/auth/me` probe, so an anonymous visitor lands on
  `/sign-in?redirect=<url>`; logout is in the account menu the one shell mounts. The shell is
  role-aware: `visibleNavSections(role)` filters the sidebar and the command palette from the one
  registry (every entry carries a `roles` array), `useCan('<area>:write')` + `<Can permission='…'>`
  (`components/crud/can.tsx`) wrap every write affordance, and `PageHeading` takes the `permission` of
  its own "Add …" — so each role sees only its own buttons. Row-level scoping is still open (T1c).
- Known log noise on boot (harmless): Flyway "MariaDB 12.x is newer than verified 11.x" and
  `Unknown system variable 'WSREP_ON'`.
