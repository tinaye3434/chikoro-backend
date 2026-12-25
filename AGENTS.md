# AGENTS.md — school-management-system

Orientation for AI agents (and humans) working in this repo. Read this file first, then the
`specs/` files it points to. `specs/` holds the contract; this file is only the map.

Last verified: 2026-12-22

## What is in this repo

| Path | What it is |
| --- | --- |
| `pom.xml`, `src/main/java/com/schoolmanagementsystem/**` | Spring Boot 4.1 REST API, Java 25, JPA + MariaDB, Flyway-owned schema. Serves `/api/**` on port 8080. |
| `src/main/resources/db/migration/*.sql` | The only place schema changes are made (`V1` baseline, `V2` zones and user scope, `V3` national calendar and price list, `V4` super admin and class rep, `V5` staff and staff type, `V6` enrollment study year). |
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
    open to every signed-in role and every resource has one writer column, one of them shared (D21) —
    `/api/roles/**` is
    `SUPER_ADMIN` alone, the national catalogue (`/api/zones/**`, academic years, terms, programmes,
    courses, fee types, fee structures) is `SUPER_ADMIN` or `NATIONAL_ADMIN`, `/api/schools/**` is
    `SUPER_ADMIN` or `ZONAL_ADMIN`, the zone-to-school mapping
    (`PUT /api/zones/{zoneId}/schools/{schoolId}`, its own `zone-schools:write` column whose rule is
    read **before** `/api/zones/**` in the chain) is `SUPER_ADMIN`, `NATIONAL_ADMIN` or `ZONAL_ADMIN`,
    the people and the money of a school (classes,
    offerings, students, staff, enrollments, invoices, payments) are `SUPER_ADMIN` or
    `SCHOOL_ADMIN`, `/api/attendance-sessions/**` is those two plus `LECTURER`,
    `/api/attendance-records/**` those three plus `CLASS_REP`, and the marks
    (`/api/coursework-results/**`, `/api/annual-exam-results/**`) are `SUPER_ADMIN` or `LECTURER` — the
    school office has no override. `/api/users/**` is delegated (super → everything but another super,
    national → zonal and below, zonal → school-level, school → lecturer/class-rep/student, enforced by
    `UserService`) and any other write is refused. Row-level scoping is still open (T1c), with one rule
    enforced everywhere a school-office write names a campus — `POST /api/invoices/bulk` plus the students,
    staff, school classes, accounts and import rows: the campus comes from the session
    (`security/SessionCampus.resolve` / `requireOwn`), so a school office writes its own school without
    naming it, a school office naming another campus (or editing a row of another campus) is a `403`, and
    an office above a school still names one. Reads stay open.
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

## Current status (2026-12-22)

- Backend: 21 resources exposed (`staff` was the last added, decision D20: `lecturers` renamed and given
  a `type`), all CRUD + filters — `/api/schools` gained `?zoneId=` — plus
  `/api/auth/{login,me,logout,csrf}`, `/api/imports` (catalog + row-wise dry run/commit of a pasted
  spreadsheet), `POST /api/invoices/bulk` (a billing run: roster resolved server-side on the caller's
  own campus, dry run, one `InvoiceService.create` per student, per-student report) and
  `PUT /api/zones/{zoneId}/schools/{schoolId}` (decision D21: the zone-to-school mapping, a body-less
  idempotent command in its own `zone-schools:write` column shared by the national and the zonal office);
  session-cookie auth with CSRF and the seven-role writer matrix in `SecurityConfig` (`security/`,
  columns in `enums/WriteArea.java`, contract in `specs/10-api-contract.md` §7); bulk import in §8,
  billing run in §9; **a student or staff record provisions its own sign-in account** (D22 —
  `userId` optional on `StudentRequest`/`StaffRequest`, `UserService.personUsername` +
  `createPersonAccount` + `INITIAL_PERSON_PASSWORD`, contract in `specs/10` §7); **the study year sits
  on each enrolment, not on the class year** (D23 — `V6__enrollment_study_year.sql` moves
  `study_year` from `class_academic_years` to `student_enrollments`, required on
  `StudentEnrollmentRequest` and bounded by the programme duration, contract in `specs/11`) and **the
  class-academic-year concept is gone** (D24 — `V7__drop_class_years.sql` drops the table and its
  endpoint: `student_enrollments` names `schoolClassId` + `academicYearId`, `class_courses` names
  `schoolClassId`, `BulkInvoiceRequest.Selector.schoolClassIds` names classes, the academic-year range
  check moved into `StudentEnrollmentService`/`InvoiceBillingService`, and `classRepOf` is
  `Class - Academic year`; contract in `specs/10`, `specs/11`, `specs/21`).
  **Classes are now timeless, programme-neutral reusable groups** (D25/D26 — `V8` drops their
  start/end years and `V9` drops programme ownership, annual enrolments name programme + academic
  year, `/api/student-class-placements` assigns one class per term and permits mixed programmes,
  offerings are term-scoped, attendance
  and coursework derive that term, and annual results name an enrolment + course). The historical
  D24 migration remains part of the chain; D25 is the current model.
  The last fully completed pre-D25 run had 85 tests green (`mvn -B test`), including `RolePermissionTests` (each `WriteArea`
  has a writer, the super administrator fills all eleven, `permissions()` matches `mayWrite`) and
  `SecurityWorkflowTests` (every column of the matrix, proved with an empty body: `400` for an allowed
  role, `403` for a refused one, the whole top row for the super administrator, plus delegated
  provisioning; the body-less mapping column is `404` for its three writers and `403` for the rest),
  `BootstrapAdminWorkflowTests` (the `dev` profile seed: one login per role, all seven, the national
  office carrying no zone and no school, and the `zone-schools:write` permission on the national and
  zonal logins), `ImportWorkflowTests` (dry run writes nothing, a commit keeps the good rows, references
  resolve by name, a `staff` row is a lecturer with a lecturer account), `BackendWorkflowTests` (the
  `staffType` facet, the rule that only a `LECTURER` may teach, the zone-to-school mapping:
  idempotent `PUT`, `404` on an unknown or soft-deleted zone or school, `?zoneId=` listing one zone, the
  class-courses/classes filters and `placesEachStudentAtItsOwnStudyYear`: two students at different
  levels, a level past the programme duration is one `400`, a second enrolment in one academic year is
  one `409`, and the list sorts by `studyYear`), `MigrationStudyYearTests` (a
  seeded `V5` database migrated to `V6`: every enrolment inherits its class year's level, the column is
  gone from `class_academic_years`, a missing level is refused and `0` fails the check),
  `MigrationDropClassYearsTests` (a seeded `V6` database migrated to `V7`: the class and year are copied
  onto every enrolment, duplicate enrolments collapse to the representative/active row, the duplicate
  offering goes with its children, the table is gone and the new unique keys refuse repeats),
  `BulkBillingWorkflowTests` (a dry run writes nothing, a commit bills at the price-list amount, a re-run
  is `SKIPPED`, a missing price is one `400`, the campus from the session: its own without naming it, a
  `403` on another, a `FAILED` row on another campus's student, a named class that is unknown/misscoped or
  outside the term's academic year, the school-office matrix),
  `SchoolScopeWorkflowTests` (the same session campus for every school-office write: students, staff and
  school classes without `schoolId` land on the office's own campus, another campus or a row of another
  campus is a `403`, the system administrator naming none is a `400`, `/api/users` provisioning is pinned
  to the campus, an import row naming a foreign school is one `FAILED` row while a kept row's account
  carries the row's school, and a person record's own account of D22: `jsmith` derived from the names
  with a `2` suffix on collision, the hash matching `password@123`, never echoed, on the profile's
  campus, none left behind by a refused write) and the
  `ApiExceptionHandler` catch-all that keeps the error envelope for every failure.
- Frontend: every screen renders inside **one shell** — `components/layout/dashboard-layout.tsx`,
  mounted by `routes/_authenticated/route.tsx` (decision D18) — so `/` (`features/dashboard/home.tsx`,
  one card per group the role can reach), the four group dashboards and every module share the same
  vertical sidebar. Every page lives under one of four group prefixes — `/academics/*`, `/people/*`,
  `/finance/*`, `/system/*` — and each group owns a dashboard (`features/dashboard/groups/`) plus a
  `$module` catch-all that serves `ComingSoonPage` **inside** that shell. Implemented modules:
  `/academics/zones`, `/academics/schools`,
  `/academics/programmes`, `/academics/courses` (+ `/academics/courses/offerings`),
  `/academics/academic-years` (+ `/academics/academic-years/terms`), `/academics/classes`,
  `/people/students`, `/people/staff`,
  `/people/enrollments`, `/people/attendance` (+ `/people/attendance/records`),
  `/people/results` (+ `/people/results/annual-exams`), `/finance/fees`
  (+ `/finance/fees/structures`), `/finance/invoices` (+ `/finance/invoices/billing`),
  `/finance/payments`, `/system/users-and-roles`
  (+ `/system/users-and-roles/roles`) and `/system/imports` (bulk CSV import, no table); settings live
  at `/system/settings/*`. Every sidebar entry is now a real screen — only `/system/help-center` still
  renders `ComingSoonPage` through the `$module` catch-all. `/people/students` stays the richer
  reference (faceted filter, option lists), `/people/staff` the one for a **discriminator** (a required
  `type` select and a `Type` facet over one campus table, D20) — both dialogs are the reference for a
  record that **provisions its own sign-in account** (D22: no `userId` sent, create shows the derived
  username + `PERSON_INITIAL_PASSWORD`, edit shows "Signs in as …"), `/academics/schools`/`programmes` the
  plain ones, `/academics/zones` the simplest national one (no filter, `alsoInvalidate: [['schools']]`;
  its *Schools in this zone* dialog is the reference for a **command outside the CRUD save** —
  `PUT /api/zones/{zoneId}/schools/{schoolId}`, the `School` row button, the form gated on
  `useCan('zone-schools:write')`, candidates filtered by `school-assignment.ts`, `['schools']`
  invalidated), and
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
  registry — the three offices above a school see every entry, the school office only the screens of
  its own school (*Classes* under Academic setup, *Invoices* and *Payments* under Billing, plus its
  people, results, users, import, help and settings screens), the lecturer, the class representative
  and the student their own (results, help and settings carry no `roles` at all) —
  `useCan('<area>:write')` + `<Can permission='…'>`
  (`components/crud/can.tsx`) wrap every write affordance, and `PageHeading` takes the `permission` of
  its own "Add …" — so each role sees only its own buttons. `useOwnSchool()` (`features/auth/queries.ts`,
  the probe's `school`) locks the campus of the student, staff, class and user forms: a school office sees
  a read-only line ("Your office writes its own campus.") and no `Select`, an office above a school keeps
  the picker; the user form's scope field follows the selected role's office (`ROLE_OFFICES` in
  `api/auth.ts`: `Zone` for a zonal account, `School` for a school-level one, none for the two offices
  above). Lists and their `School` facets stay open, and row-level scoping is still open (T1c).
- Known log noise on boot (harmless): Flyway "MariaDB 12.x is newer than verified 11.x" and
  `Unknown system variable 'WSREP_ON'`.
