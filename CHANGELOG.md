# Changelog

All notable changes to the AMFCC School Management System.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Nothing has been
tagged yet, so there are no dated version sections: current work lives under `[Unreleased]`.
The first git tag creates the first dated section.

`specs/` records what is true *now*; this file records *when* something landed and why.
One line per user-visible change, in the same commit as the change, grouped under
Added / Changed / Deprecated / Removed / Fixed / Security, ending with the commit's short SHA.

## [Unreleased]

### Fixed

- V8 creates the replacement course-offering index before dropping the old one, preserving foreign-key support on MariaDB. (`uncommitted`)

### Changed

- Added a Dashboard entry for every role and redesigned the landing page around scoped summaries, follow-up lists and shortcuts. (`uncommitted`)

- Manual invoices and bulk billing support a quantity on each fee line, with the saved invoice showing unit prices and line totals. (`uncommitted`)

- Enroll students once per programme episode, keep dated class assignments across terms, and progress or graduate automatically from annual exams with administrator review for consequential corrections. (`uncommitted`)

- Classes are reusable across academic years. Annual enrolments now hold programme and study year, term placements hold class membership and representative duty, and course offerings are term-scoped. Attendance/coursework use the offering's term; annual exam results attach to an annual enrolment and course. Development-only teaching data is discarded by migration rather than guessed. (uncommitted)
- Classes no longer belong to a programme. Students from different programmes may share a class, and every class offering is available to its term placements. Programme remains on the annual enrolment. (`uncommitted`)

### Added

- Combined student enrollment run: `/people/enrollments/new` previews and commits up to 500 annual enrollments with their term placements through `POST /api/student-enrollments/bulk`, including campus-scoped selection, per-student class overrides, atomic row writes and a per-student report. (`uncommitted`)

- Backend: the study year moves to the enrolment (D23) - `V6__enrollment_study_year.sql` adds
  `student_enrollments.study_year` (temporary `DEFAULT 1`, backfilled from the class-year row, the
  default dropped, `CHECK (study_year >= 1)`), so two students of one class year can sit at different
  levels (a repeater next to a promoted classmate). `StudentEnrollmentRequest` requires `studyYear`
  (`@NotNull @Min(1)`; above the programme's `durationYears` is `400 "Study year exceeds programme
  duration"`), the response carries it before `enrollmentDate`, and `/api/student-enrollments` sorts by
  it. `MigrationStudyYearTests` seeds a `V5` database and proves the backfill, the dropped default and
  the check; `BackendWorkflowTests.placesEachStudentAtItsOwnStudyYear` covers mixed levels, the bound
  and the sort. (e2fe251)
- Frontend: the enrollments screen gains the level (D23) - a sortable *Study year* column, a required
  number field in the dialog (default 1, `studyYear` in `StudentEnrollmentInput` and the zod schema), the
  details-dialog row, and `studyYear` in `ENROLLMENT_SORT_FIELDS`; the class-year option label is now
  `Class · Year`. (e2fe251)
- Backend: a student and a staff record bring their own sign-in account (D22) - `StudentRequest.userId`
  and `StaffRequest.userId` become optional; left out, `StudentService`/`StaffService` call
  `UserService.createPersonAccount(firstName, lastName, role, schoolId)` inside the same transaction,
  after `SessionCampus` resolved the campus, so a `400`/`403` refused profile leaves no account behind.
  The username is `personUsername(firstName, lastName)` (first initial + surname, lower-cased,
  letters and digits only, `2`, `3`, … on collision), the password the `INITIAL_PERSON_PASSWORD`
  constant (`password@123`, BCrypt-hashed, never echoed), the role `STUDENT` for a student and
  `LECTURER` for every `StaffType`; an explicit `userId` and an edit that names none keep the existing
  account. `POST /api/students` / `POST /api/staff` answer the account as `fields.user`.
  (`SchoolScopeWorkflowTests.aPersonRecordProvisionsItsOwnAccount`.) (e2fe251)
- Frontend: the students and staff dialogs have no account picker (D22) - neither sends a `userId`;
  create shows the credentials the server will derive (first initial + surname, `password@123`, mirrored
  by `PERSON_INITIAL_PASSWORD` in `api/users.ts`) and edit names the account the person already signs in
  with ("Signs in as …"). `listUserOptions()` and `queryKeys.userOptions` are deleted with the picker;
  `staff-form-dialog.test.tsx` is new and `student-form-dialog.test.tsx` is rewritten. (e2fe251)
- Backend: the zone-to-school mapping (D21) - `WriteArea.ZONE_SCHOOLS` (`zone-schools:write`, granted to
  the national and the zonal office beside the super administrator) gates one body-less, idempotent
  `PUT /api/zones/{zoneId}/schools/{schoolId}` (`ZoneSchoolController`, `SchoolService.assignZone`,
  `404` for an unknown or soft-deleted zone or school), declared **before** the `/api/zones/**`
  catalogue rule so the zonal office is not refused; `?zoneId=` joins the shared list signature and
  `SchoolController.specification()` filters `/api/schools` by it. (e2fe251)
- Frontend: the *Schools in this zone* dialog on `/academics/zones` (D21) - a `School` row button (not
  `<Can>`-wrapped: reads are open) opens the zone's members (`GET /api/schools?zoneId=`) plus, for
  `zone-schools:write`, a picker of the other schools that calls `assignSchoolToZone()` and invalidates
  `['schools']`; `Permission` gains `zone-schools:write`, `SchoolListParams` gains `zoneId`, and
  `school-assignment.ts` (+ test) holds the pure filtering and label logic. (e2fe251)
- Backend: seven roles in four offices (D16) - `RoleEnum` becomes `SUPER_ADMIN`, `NATIONAL_ADMIN`,
  `ZONAL_ADMIN`, `SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT`, with `Office.SYSTEM` for the
  break-glass account and `provisionableRoles()`; `SecurityConfig` re-cuts the writer matrix (roles super
  only, the national catalogue super + national, schools super + zonal, the people and the money super +
  school, sessions super + school + lecturer, records those three + `CLASS_REP`, marks super + lecturer,
  so the school office loses its mark override); `V4__super_admin_and_class_rep.sql` inserts the two new
  role rows, retires `GUARDIAN` with the accounts that held it and adds
  `student_enrollments.class_representative`; `RolesBootstrap` retires a role row the enum dropped and
  promotes the configured bootstrap account to `SUPER_ADMIN`. (`25a8da2`)
- Backend: the campus staff table (D20) - `V5__staff_and_staff_type.sql` renames `lecturers` to `staff`
  and adds `type ENUM('ACCOUNTANT','ADMINISTRATOR','LECTURER','LIBRARIAN','SUPPORT') NOT NULL DEFAULT
  'LECTURER'`, so the school office, an accountant, a librarian and the support staff get a profile
  beside the lecturers instead of a table of their own. `Staff`/`StaffRequest`/`StaffService`/
  `StaffController` replace the five `Lecturer*` classes at `/api/staff`, `?staffType=` joins the shared
  filter signature and `type` the sort allow-list, and `ClassCourseService` answers `400` for any
  `lecturerId` that is not a `LECTURER` (marks belong to whoever teaches the course, D16). The import
  target is `staff` and still creates `LECTURER` rows only; `GET /api/auth/me` returns `staffId`
  instead of `lecturerId` (`serialVersionUID` 4). (`a666670`)
- Frontend: the staff screen (D20) - `api/staff.ts` (`STAFF_TYPES`, `STAFF_TYPE_LABELS`, `type` on the
  read and the write), `features/staff/` with a required Type select in the dialog, a Type facet and a
  `type` sort, `/people/staff` in the one nav registry, the People dashboard card and chart, and
  `listStaffOptions()` filtering `staffType=LECTURER` so the offering form offers lecturers and nothing
  else. (`a666670`)
- Frontend: the Zones screen - `/academics/zones` (`api/zones.ts`, `features/zones/`) manages the zonal
  offices `/api/zones` already exposed: no filter, `name`/`status` sort, the status select only while
  editing, `zones:write` on the "Add" and the row actions, and `alsoInvalidate: [['schools']]` because
  a school row shows its zone. (`a666670`)
- Backend: the class representative (D17) - a student that fills the attendance register of the class
  year its enrolment marks, at most one active representative per class year (`409` from
  `StudentEnrollmentService`), with `CurrentUser` carrying `studentId`/`lecturerId`/`classRepOf`
  (`serialVersionUID` 3) and `AuthUserResponse` adding those plus `provisionableRoles`, so one session
  probe tells the SPA whose register and which roles it may write. (`25a8da2`)
- Backend: the invoice billing run (D19) - `POST /api/invoices/bulk` (`InvoiceController#bulk`,
  `InvoiceBillingService`) creates one term invoice per enrolled student of a `selector` (school, optional
  class years) narrowed by `studentIds`, prices a line from the national price list when it leaves
  `amount` blank, bills every student through `InvoiceService.create` in its own transaction behind a row
  lock, rolls every row back on `dryRun`, and answers a `BulkInvoiceReport` of
  `VALID`/`CREATED`/`SKIPPED`/`FAILED` rows (`onExisting: SKIP` by default, max 500 students). No
  migration and no `SecurityConfig` change: the route inherits the school office's column on
  `/api/invoices/**`. (`25a8da2`)
- Frontend: `/finance/invoices/billing` - a third tab on the invoices entry (`features/invoice-billing/`)
  that posts the run and renders its report: selection in the URL (`parseBillingSearch`), fee lines and
  `onExisting` on the page, "Check" then "Bill N students" over one mutation like `/system/imports`,
  `useCan('school-data:write')`, `['invoices']` invalidated after a commit, and the price list shown under
  each line. 310 tests in 44 files (`search.test.ts` added). (`25a8da2`)
- Docs: `specs/00`, `10` §9, `11`, `30` *Billing run*, `40`, `ROADMAP` phase 19 + D19, `README.md`
  §2/§8.10/§12 and `AGENTS.md` follow the billing run. (`25a8da2`)
- Frontend: `api/auth.ts` declares the seven roles, `OfficeName` gains `SYSTEM`, the `Permission` union
  gains `attendance-sessions:write`/`attendance-records:write`/`results:write`, `AuthUser` carries
  `studentId`, `lecturerId`, `classRepOf` and `provisionableRoles`, and the sidebar registry shows
  `/system/users-and-roles` and `/system/imports` to the super administrator. (`25a8da2`)
- Frontend: one dashboard shell for every role (ROADMAP D18) - `routes/_authenticated/route.tsx` mounts
  `components/layout/dashboard-layout.tsx` around every screen, `/` becomes the home dashboard
  (`features/dashboard/home.tsx`, one card per group the role can reach), and `GroupLayout`,
  `LauncherLayout`, `TopNav`, `GroupSwitcher`, the four per-group `route.tsx` files and the
  launcher-only `ConfigDrawer withSidebar` mode are gone; `sidebar-data.ts` gains
  `visibleNavSections(role)` plus a `roles` array on every entry (the four administrators see
  everything, the lecturer the coursework it teaches, the class representative the register, the student
  its own records), `CommandMenu` lists the same sections and opens with Home, `PageHeading` requires
  the `permission` of its own "Add …" (the marks ask for `results:write`, the register for
  `attendance-records:write`, the sessions for `attendance-sessions:write`, so the school office lost
  its marks button and the lecturer gained one), and `UserFormDialog` offers only
  `AuthUserResponse.provisionableRoles`, labelled through `ROLE_LABELS`. (`25a8da2`)
- Backend: the office model and the zone level (D12) - `RoleEnum` becomes the six roles
  (`NATIONAL_ADMIN`, `ZONAL_ADMIN`, `SCHOOL_ADMIN`, `LECTURER`, `STUDENT`, `GUARDIAN`) carrying
  `office()`, `permissions()` and `canProvision()`; a new `/api/zones` resource (entity, repository,
  DTO, service, controller, mapper) written by the national office only; `V2__zones_and_user_scope.sql`
  adds the `zones` table, nullable `schools.zone_id`, `users.zone_id`/`users.school_id` and renames the
  old `ADMIN` role to `NATIONAL_ADMIN`; `/api/auth/me` now returns `office`, `zone`, `school` and
  `permissions`, and `CurrentUser` carries the flattened scope in the session. (`25a8da2`)
- Backend: `security/DevSeedRunner` (`dev` profile, `@Order(2)`, D15) seeds one working login per role -
  `zonaladmin`, `schooladmin`, `lecturer1`, `student1`, `guardian1` - plus the `Demo Zone` / `Demo Campus`
  they hang off, from `app.seed.*` properties in the form `username:password`; blank seeds nothing and a
  second boot adds nothing, so every column of the writer matrix is testable in the SPA. (`25a8da2`)
- Backend: delegated provisioning (D14) - every office may call `/api/users`, and
  `RoleEnum.canProvision()` caps what it may create (national any role, zonal the school-level roles,
  school lecturer/student/guardian), with `ForbiddenException` (`403`) for anything above. (`25a8da2`)
- Frontend: the shell now gates on the server's permission list - `api/auth.ts` declares the six roles,
  `OFFICE_LABELS`, `OFFICE_ROLES` and the `Permission` union, `useCan('<area>:write')` +
  `<Can permission='…'>` (`components/crud/can.tsx`, replacing `AdminOnly`) wrap every row
  Edit/Delete/Reset button with its resource's writer permission, the account menu shows the role, its
  office and its zone/school, and the `/system/imports` screen uses `useCan('imports:write')`. (`25a8da2`)
- Backend: the resource API - 22 CRUD resources on the `ResourceResponse` envelope, soft delete on
  `DELETE`, per-resource filter and sort allow-lists, Flyway-owned MariaDB schema (22 tables in
  `V1__initial_schema.sql`). (`3308b5d`)
- Backend: OpenAPI at `/swagger-ui.html`, and an H2-backed integration suite of 8 tests covering
  the full HTTP cycle. (`3308b5d`)
- Frontend: React 19 + TypeScript SPA from the shadcn-admin template (TanStack Router/Query,
  Tailwind v4, shadcn/ui) with a `/api` dev proxy. (`ed00141`)
- Frontend: `/students` module - URL-driven table with search, filters and sort, plus create/edit
  forms against the live API. (`ed00141`)
- Docs: `AGENTS.md` and the `specs/` contract (domain, API, fields, architecture, database,
  frontend, sync checklist, gates, playbooks). (`e0f5ca6`)
- Docs: root `README.md` as the human-facing entry point (`ffaebab`); this changelog.
- Frontend: `/schools` module on the shared table stack - URL-driven paging and `name`/`status` sort
  over `/api/schools`, status badges, create/edit/delete through the CRUD shell, and a zod-validated
  form with an optional email. No faceted filter: the resource declares none. (`0c1b220`)
- Frontend: shared list foundation for the remaining modules - `lib/list-search.ts` (page/size/id/sort
  parsers), `hooks/use-server-sort.ts` (`?sort=` <-> `SortingState`), `pageNumbering: 'zero-based'` and
  honoured `pageKey`/`pageSizeKey` in `useTableUrlState`, `pageSizes`/`showSearch` props on the
  data-table components, and `components/crud/` (`PageHeading`, `ListError`/`ListSkeleton`/`ListEmpty`,
  `RecordDetailsDialog`, `DeleteRecordDialog`, `useSaveMutation`, `useDeleteMutation`). (`71f61db`)
- Frontend: `api/lookups.ts` with the shared `listSchools`/`listUsers` option loaders. (`71f61db`)
- Frontend: `/programmes` module on the shared table stack - URL-driven paging and
  `code`/`name`/`durationYears` sort over `/api/programmes`, a numeric duration field whose zod schema
  mirrors `@Min(1)` only, CRUD through the CRUD shell, and the `409` "Programme code already exists"
  rendered as the form's root error (the body carries no `fieldErrors`). (`84542a2`)
- Frontend: `/courses` module - `/api/courses` only (`code`/`name` catalogue, `code`/`name` sort,
  same root-error path for "Course code already exists"); `/api/class-courses` stays deferred until
  `/classes` ships. (`84542a2`)
- Docs: `/programmes` implemented and `/courses` partial in the `specs/00` matrix, the four-module
  reference hierarchy, root-error path and no-`getX` rule in `specs/30`, the per-module
  `search.test.ts` list in `specs/40`, the playbook's duplicate-error step, and the `AGENTS.md` /
  `README.md` status. (`84542a2`)
- Docs: root `ROADMAP.md` - the phase-by-phase plan: progress table, phases 3-13 with endpoints,
  dependencies and backend gaps, tracks T1-T5, O1, the unbuilt reusable pieces, the verified
  filter-gap table, open decisions D1-D3 and the per-phase exit criteria; linked from `README.md`,
  `specs/README.md` and `AGENTS.md`. (`a47c3e8`)

- Backend: `academicYearId` list filter - it joins the shared `QueryParameters` /
  `BaseCrudController.list(...)` signature and `TermController` applies it, so the terms of one
  academic year can be listed; `filtersTermsByAcademicYear()` covers the filter and the ignored
  filter case. (`5137d11`)
- Frontend: `/academic-years` and `/academic-years/terms` - the first two-resource entry, on two
  sibling routes plus the shared `ModuleTabs` strip. URL-driven paging,
  `name`/`startDate`/`endDate` sort for years and `name`/`termNumber`/dates for terms, a school facet
  on years and an academic-year facet on terms, zod forms with `DatePicker` date fields, and the
  `409`/`400` messages (duplicate year, duplicate term number, term dates outside the year) rendered
  as form root errors. (`5137d11`)
- Frontend: `lib/dates.ts` (`toIsoDate`/`fromIsoDate`/`formatIsoDate`) so `LocalDate` fields never
  shift a day through `new Date('yyyy-MM-dd')`, plus an optional `disabled` predicate on
  `DatePicker` that defaults to the birth-date rule. (`5137d11`)
- Docs: the two-resource convention (decision D1) in `specs/30`, `academicYearId` in the `specs/10`
  and `README.md` filter tables, the date-field rule in the playbook, and the `specs/00` /
  `AGENTS.md` status. (`5137d11`)

- Backend: `schoolClassId` list filter - shared `QueryParameters` / `BaseCrudController.list(...)`
  plumbing again, applied by `ClassAcademicYearController` together with the shared `academicYearId`;
  `filtersClassAcademicYearsByClassAndYear()` covers both. (`229c85d`)
- Frontend: `/classes` and `/classes/class-years` - classes (`name` sort, school facet) and the
  class-academic-year rows that put a class into a year (`studyYear` sort, class + academic-year
  facets), on two sibling routes behind the shared `ModuleTabs` strip, with zod forms for both.
  (`229c85d`)
- Frontend: `api/school-classes.ts`, `api/class-academic-years.ts` and the shared
  `listProgrammeOptions` / `listSchoolClassOptions` loaders. (`229c85d`)
- Docs: `schoolClassId` in the `specs/10` and `README.md` filter tables, the `/classes` modules in
  `specs/00`, `specs/30`, `specs/40` and `AGENTS.md`. (`229c85d`)

- Frontend: `/lecturers` - a plain module over `/api/lecturers` (`firstName`/`lastName`/`email`
  sort, school facet) with a nullable `gender` select (`M`/`F`/not specified), user + school pickers
  and the duplicate-user `409` rendered as a form root error. No backend change. (`23ead3e`)
- Docs: `/lecturers` implemented in the `specs/00` matrix, the module/test lists in `specs/30` and
  `specs/40`, and the `README.md` / `AGENTS.md` status. (`23ead3e`)

- Backend: `/api/class-courses` now filters on `classAcademicYearId`, `courseId` and `lecturerId`
  (shared `QueryParameters` plumbing) and allow-lists the dotted sort keys `course.name`,
  `lecturer.lastName` and `classAcademicYear.studyYear`; `filtersAndSortsClassCoursesByYearCourseAndLecturer()`
  covers filters, the dotted sorts and the rejection of a bare `lecturer` sort. (`d785610`)
- Frontend: `/courses/offerings` - the class-course offerings screen (`course.name` /
  `lecturer.lastName` / `classAcademicYear.studyYear` sort, class-year + course + lecturer facets),
  on a sibling route behind the same `ModuleTabs` strip as `/courses`, which now takes `/courses`
  out of partial status. (`d785610`)
- Frontend: `SORT_PATTERN` accepts dotted sort keys, and `api/lookups.ts` supports composite labels
  (a `label(fields)` callback) plus the `listCourseOptions` / `listLecturerOptions` /
  `listClassYearOptions` loaders. (`d785610`)
- Docs: the dotted-sort rule in `specs/10`, `specs/30` and `specs/31`, the `/courses` matrix row and
  the filter tables in `specs/00` / `README.md`, and the `AGENTS.md` status. (`d785610`)
- Frontend: `/` is now a horizontal group launcher and every page lives under a group prefix -
  `LauncherLayout` (top bar, no sidebar), `GroupLayout` per group, a dashboard per group and a
  `<group>/$module.tsx` catch-all that renders `ComingSoonPage` inside that group's shell.
  `components/layout/data/sidebar-data.ts` became the single nav registry (`moduleGroups`,
  `moduleGroupById`, `navByGroup`, `moduleTitle`) consumed by the sidebar, the command palette (one
  heading per group plus "All groups"), the launcher cards and the dashboards. (`5e6844e`)
- Frontend: group dashboards for Academics, People, Finance and System - KPI cards, bar charts and
  `planned-card`s, all fed by `api/dashboard.ts#countResource` (`page=0&size=1` → `totalElements`,
  60 s stale time) so no screen shows demo data. Deleted the template's fake-data dashboard
  components; `recharts` is now genuinely used. (`5e6844e`)
- Frontend: `src/components/layout/data/sidebar-data.test.ts` guards the registry (unique ids and
  URLs, every URL inside its group prefix, `moduleTitle` lookups) and the palette test now asserts
  the grouped groups and URLs. (`5e6844e`)
- Frontend: `/people/enrollments` module on the shared table stack - URL-driven paging and
  `enrollmentDate`/`status` sort over `/api/student-enrollments`, student / class-year / status
  facets, `ENROLLED`/`COMPLETED`/`WITHDRAWN` badges, and CRUD through the CRUD shell with a zod form
  that defaults to today + `ENROLLED` and renders the out-of-year `400` and the duplicate `409` as
  form root errors. Options come from the new `listStudentOptions()` (`number · name`, composite
  label) and the existing `listClassYearOptions()`; the People dashboard counts enrolments and drops
  that `planned-card`. (`05e148c`)
- Frontend: `lib/list-search.ts#parseOptionalEnum` (+ tests) - an optional enum facet (`?status=`)
  stays unset instead of falling back to a default the backend does not have. (`05e148c`)
- Backend: `classAcademicYearId` filter on `/api/student-enrollments` (D2 recipe), proven by
  `filtersStudentEnrollmentsByClassYear()`; the suite is 12 tests. (`05e148c`)
- Frontend: `/people/attendance` and `/people/attendance/records` - the first master-to-detail pair, on
  two sibling routes behind the shared `ModuleTabs` strip. Sessions carry `classCourse`/`term` facets and
  a `sessionDate` sort, records carry `session`/`student` facets plus a present/absent facet and a
  `status` sort, both with zod forms through the CRUD shell; a session row opens a **roster** dialog that
  resolves the class from the session's `classCourseId`, lists its `ENROLLED` students and saves one
  record per student, with the `400`/`409` of a row shown inline. (`30f329c`)
- Frontend: the People dashboard counts attendance sessions and records and drops the attendance
  `planned-card`; `/people/results` is now the group's only placeholder. (`f4f688a`)
- Frontend: `api/attendance-sessions.ts`, `api/attendance-records.ts` and the
  `listTermOptions`/`listClassCourseOptions`/`listAttendanceSessionOptions` loaders - a record keeps a
  bare `attendanceSessionId`, so the records table labels sessions through a `sessionLabels` map.
  (`30f329c`)
- Frontend: `lib/list-search.ts#parseOptionalBoolean` (+ tests) so an unset present/absent facet stays
  unset instead of falling back to `true`. (`30f329c`)
- Backend: `attendanceSessionLifecycle()` in the workflow suite - session and record CRUD over real HTTP
  paths, the `400` for a session outside its term and the `409` for a duplicate record; the suite is 16
  tests. (`30f329c`)
- Docs: phase 8 of `ROADMAP.md` closed (and moved to the completed phases), the `/people/attendance` row
  in `specs/00`, the master-to-detail convention in `specs/30`, the module/test lists in `specs/40`, and
  the `README.md` / `AGENTS.md` status. (`30f329c`)
- Frontend: `/people/results` and `/people/results/annual-exams` - the last People placeholder becomes a
  two-resource module of two **independent** resources behind the shared `ModuleTabs` strip. Coursework
  rows carry student / offering / term / result facets and a `mark` sort, annual exam rows the same minus
  the term, both defaulting to `mark,desc` and rendering `PASS`/`FAIL` badges; the zod forms mirror
  `ResultSupport` (`0 <= mark <= maxMark`, `maxMark > 0`) and never send the derived status, so the
  duplicate `409` and the not-enrolled `400` land in the form's root slot. A row keeps a bare
  `classCourseId`, labelled from `listClassCourseOptions()` through a `classCourseLabels` map. (`dd087f8`)
- Frontend: `api/coursework-results.ts`, `api/annual-exam-results.ts` and a shared `api/result-status.ts`
  - the enum lives in one place because both resources store the same two values, and no `*Input` type
  carries `status`. (`22c4a3f`)
- Frontend: `features/results/` holds what the two result pages share - `tabs.ts` plus `schema.ts`
  (`RESULT_STATUS_LABELS`, `formatMark` for `DECIMAL(38,2)`, and the `mark`/`maxMark` fields both schemas
  reuse), covered by `features/results/schema.test.ts`. (`dd087f8`)
- Frontend: the People dashboard counts coursework and annual exam results and drops the results
  `planned-card`; the group has no placeholder left. (`c3a6feb`)
- Docs: phase 9 of `ROADMAP.md` closed (and moved to the completed phases), the `/people/results` row in
  `specs/00`, the independent-two-resource convention in `specs/30`, the module/test lists in `specs/40`,
  and the `README.md` / `AGENTS.md` status. (`dd087f8`)
- Frontend: `/finance/fees` and `/finance/fees/structures` - the last Finance placeholder becomes a
  two-resource module behind the shared `ModuleTabs` strip. Fee types are a flat catalogue (no facet,
  `code,asc` default, `code`/`name` sort); fee structures carry a **school** facet keyed on the
  `school` column id and written to `?schoolId=` - the only filter the endpoint has - plus
  `amount`/`currency` sorts and an `amount,asc` default, with the amount and the currency in their own
  cells so both stay sortable. The zod forms mirror the backend (`amount` strictly positive,
  `currency` a `Select` over `CurrencyEnum`, `code`/`name` trimmed), so the duplicate `409`s and the
  `404` for an unknown school or fee type land in the form's root slot. (`ae0741e`)
- Frontend: `api/fee-types.ts`, `api/fee-structures.ts`, a shared `api/currency.ts` for `CurrencyEnum`,
  and `listFeeTypeOptions()` (`CODE · Name`) - a fee structure response carries both references, so no
  table needs a lookup map. (`62d628c`)
- Frontend: `lib/money.ts` (+ tests) - `formatAmount`/`formatMoney` always show the two decimals of
  `DECIMAL(38,2)` and append the ISO code (`1,250.00 USD`) instead of a symbol, because `ZWG` has none;
  `features/fees/` holds the tab strip and the `amount`/`currency` fields both schemas reuse.
  (`62d628c`)
- Frontend: the Finance dashboard counts fee types and fee structures and its two KPI cards now drill
  into the real routes; invoices and payments stay `planned-card`s. (`fb989ee`)
- Docs: phase 10 of `ROADMAP.md` closed (and moved to the completed phases), the `/finance/fees` row in
  `specs/00`, the fee-pair convention and `lib/money.ts` in `specs/30`, the module/test lists in
  `specs/40`, the `README.md` status/§2/§12 rows and the `AGENTS.md` status. (`ae0741e`)
- Frontend: `/finance/invoices` - a URL-owned table over the flat `InvoiceResponse` (invoice number,
  student, school, term, total, paid, balance, currency, status) with school/student/term/status
  facets, a `createdAt,desc` default sort (the `INV-` suffix is a random slice, not a sequence) and
  `UNPAID`/`Partly paid`/`Paid` badges. The form is the first nested collection editor: `useFieldArray`
  rows of fee type + amount with add/remove, a live `formatMoney()` total the server recomputes,
  `items[i].field` validation errors rewritten to react-hook-form paths, and the total-below-payments
  and locked-currency `400`s plus the unknown-student/term/fee-type `404`s in the root slot.
  (`a3f0a47`)
- Frontend: `api/invoices.ts` and `api/invoice-status.ts` - decision D3 keeps `InvoiceResponse` as the
  documented exception, so the flat `Invoice` type is declared by hand (no `fields`, no `getInvoice`;
  `GET /api/invoices/{id}/items` stays unmodelled because every row carries its items), and
  `INVOICE_STATUSES` sits beside `CurrencyEnum` for the payments phase. `RecordDetailsDialog` gained
  an optional `children` slot so the details dialog can show the line items without a bespoke dialog.
  (`ca6b07f`)
- Frontend: the Finance dashboard counts invoices and drills into all three routes, leaving payments as
  the group's only `planned-card`. (`5a4c232`)
- Docs: phase 11 of `ROADMAP.md` closed (and moved to the completed phases), decision D3 recorded as
  decided and T3 closed, the `/finance/invoices` row in `specs/00`, the invoice exception in `specs/10`,
  the nested-collection convention and module/test lists in `specs/30`, the D3 note in `specs/31`, the
  test lists in `specs/40`, the `README.md` §2/§12 rows and the `AGENTS.md` status. (`5a4c232`)
- Frontend: `api/payments.ts` and `api/payment-status.ts` - the `PaymentResponse` envelope typed out
  (`invoiceId` is a **bare id**, and `school`/`currency` are copied from the invoice, so neither is ever
  sent), `PAYMENT_STATUSES`, and the params the controller really filters on (`schoolId`, `invoiceId`,
  `status`). `api/invoices.ts` gained `InvoiceOption` + `listInvoiceOptions()` (`page=0&size=100`, key
  under `['invoices']`), because a payment row names its invoice and nothing else does. (`cd64c9d`)
- Frontend: `/finance/payments` - a URL-owned table over the payment envelope (invoice, receipt, amount,
  status, currency) with school/invoice/status facets, a `createdAt,desc` default sort (the `RCT-` suffix
  is a random slice, not a sequence) and `PENDING`/`Completed`/`Failed` badges. The invoice facet
  synthesises a `{ label: 'Invoice #N' }` option when `?invoiceId=` falls outside the 100-row window (the
  chip is resolved by lookup in `options`), and the form's picker holds the bare id, so a drilled-in
  invoice arrives pre-selected; the exceeds-the-invoice-total `400`, duplicate-receipt `409` and
  unknown-invoice `404` land in the form's root slot. (`e2e49f6`)
- Frontend: the invoice table grew a `Receipt` row action that deep-links into
  `/finance/payments?invoiceId=…` through `invoicePaymentsSearch()` in `features/payments/search.ts` - a
  typed `Link` must name every required param, so the helper returns the whole `PaymentSearch` and its
  test proves the drill-down URL round-trips through `parsePaymentSearch`. (`8b38d01`)
- Frontend: the Finance dashboard counts payments, so all four Finance KPI cards drill into real routes
  and the group's last `planned-card` section is gone. (`601173a`)
- Docs: phase 12 of `ROADMAP.md` closed (and moved to the completed phases), decision D7 recorded, the
  `/finance/payments` row in `specs/00`, the *Drill-down links between modules* convention and the
  `alsoInvalidate` rule in `specs/30`, the cross-resource invariant and checklist item in `specs/31`, the
  payment tests in `specs/40`, the bare-parent-id / recalculation / drill-down recipes in the
  add-frontend-module playbook, the `README.md` §2/§12 rows and the `AGENTS.md` status. (`601173a`)
- Backend: session-cookie authentication - `POST /api/auth/login`, `GET /api/auth/me`,
  `POST /api/auth/logout` and `GET /api/auth/csrf` in `controller/AuthController.java` over the
  `security/` package (one filter chain, `AppUserDetailsService`, `CurrentUser`, `RolesBootstrap`).
  The `SCHOOLSESSION` cookie is `HttpOnly`/`SameSite=Lax` with a 30-minute timeout; reads need any
  session, writes and `/api/users/**` / `/api/roles/**` need `ADMIN`, and `401`/`403` keep the
  documented `ApiError` body (`specs/10` §7). (`582df98`)
- Backend: `SecurityWorkflowTests` (11 tests) pins that contract - anonymous `401`, non-admin write
  `403`, a real `POST /api/auth/login` session that never keeps the BCrypt hash, sign-out for every
  signed-in role (and `401` without one), the `XSRF-TOKEN` cookie from `/api/auth/csrf`, the
  CSRF header requirement and the `401` a revoked session gets - taking the suite to 27 tests.
  (`582df98`)
- Docs: `specs/10` §7 (auth/session/CSRF contract, the who-may-call-what matrix), `specs/20` §Security
  and the package row, the `specs/00` actor model, `specs/30` (client credentials + the missing guard),
  `specs/40` test notes, `README.md` §2/§6.3/§6.5/§7/§8.5/§8.8/§11.1/§12, `AGENTS.md` rules 2/10/11
  plus the status block, and `ROADMAP.md` T1 (`[~]`) with decision D8. (`582df98`)
- Backend: a local super administrator for development - `application-dev.properties` fills
  `app.security.bootstrap-admin-username`/`-password` with `superadmin` / `Superadmin@123` and the
  `spring-boot-maven-plugin` starts the `dev` profile for `mvn spring-boot:run`, so a fresh database is
  usable from the SPA without exporting anything. `RolesBootstrap` still creates an admin only while
  none exists (the seed never overwrites a real account) and a packaged jar carries no profile, so a
  deployment keeps needing `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD`.
  `BootstrapAdminWorkflowTests` pins it on its own H2 database with the credentials read from the
  profile and a real `POST /api/auth/login` - suite is 29 tests. (`f3427ac`)
- Frontend: `/sign-in` (`routes/(auth)/sign-in.tsx` + `features/auth/`) - the SPA's first page outside
  the shells. A zod form asks `GET /api/auth/csrf` for the token, posts `POST /api/auth/login`, seeds
  the session probe with the answer and returns to `?redirect=`; wrong credentials render the API's
  message on the form instead of a toast. (`f3427ac`)
- Frontend: the session probe (`features/auth/queries.ts` on `queryKeys.currentUser`) and the guard in
  `routes/_authenticated/route.tsx` - every screen, `/` included, now redirects an anonymous visitor
  to `/sign-in?redirect=<url>`, and `features/auth/search.ts` keeps that param to in-app paths only so
  the page cannot be used as an open redirect. Signed-in visitors are sent on to the target. (`f3427ac`)
- Frontend: an account menu (`features/auth/user-menu.tsx`) in the launcher header and the group
  sidebar footer - username, role label and Sign out, which posts `/api/auth/logout`, clears the query
  cache and returns to `/sign-in`. (`f3427ac`)
- Frontend: a `401` from any query or mutation (`main.tsx`) is treated as an expired session - the probe
  is set to `null` and the router re-runs, so the guard redirects instead of every screen toasting the
  same error. (`f3427ac`)
- Docs: `specs/10` §7 first start (the dev seed), `specs/30` §Authentication in the SPA plus the folder
  map and routing rules, `specs/31` (the `/api/auth/**` types outside the resource tables), `specs/40`
  (29 tests, the new test files and how the seed is tested), `README.md` §6.3-6.5/§7/§8.8,
  `AGENTS.md` commands, rule 11 and status, and `ROADMAP.md` T1. (`f3427ac`)
- Frontend: `/system/users-and-roles` (+ `/system/users-and-roles/roles`) - the last `ComingSoonPage`
  behind a sidebar entry. `api/users.ts` models the write-only password as optional (required on
  create, blank on edit keeps the stored hash) and the reset is its own mutation over
  `POST /api/users/{id}/password` behind `ResetPasswordDialog`, because it ends that account's
  sessions; `api/roles.ts` + `listRoleOptions()` feed a `Select` limited to the four canonical
  `RoleEnum` names, so `RoleService.canonicalName` cannot be tripped by a typo. Two sibling routes
  behind `ModuleTabs`, `USER_SORT_FIELDS`/`ROLE_SORT_FIELDS` with their search tests, and a `role`
  column read from the row's own `Reference` (no lookup needed to pre-select the edit form). (`358117d`)
- Frontend: the system dashboard counts users and roles and both cards drill into their lists, like
  every other group. (`358117d`)
- Docs: `README.md` §1/§2/§12 (the stale "no login screen yet" status, the auth row and the `soon`
  module row), `AGENTS.md` status, `specs/00` matrix row, `specs/30` catch-all note and the eight
  two-resource entries, and `ROADMAP.md` phase 13 ticked with *Remaining screens* closed. (`358117d`)
- Frontend: a role-aware shell (ROADMAP T1a) - `useCanWrite()` is `ADMIN`-only, so `PageHeading` hides
  its "Add …" button and the new `<AdminOnly>` (`components/crud/admin-only.tsx`) wraps every row
  Edit/Delete/Reset button in the 21 `columns.tsx` files. Nav entries take `roles: RoleName[]` and
  `visibleNavGroups(groupId, role)` filters the sidebar and the command palette from the single
  registry - `/system/users-and-roles` is `ADMIN`-only - while an unknown role still sees everything,
  because the `_authenticated` guard owns that case. The server stays the enforcement; the SPA only
  stops offering what would answer `403`. (`880b29d`)
- Docs: `specs/30` §Role-aware UI plus the registry/session-probe rows, the `specs/00` actor model,
  the `README.md` §12 auth row, the `AGENTS.md` status and `ROADMAP.md` T1. (`880b29d`)
- Backend: bulk import - `GET /api/imports` returns an `ImportCatalog` (schools, programmes, courses,
  students, lecturers: columns, type, required, allowed values, blank-cell default) and
  `POST /api/imports/{resource}` takes rows of text cells plus `dryRun` and answers an `ImportReport`
  with one `VALID`/`CREATED`/`FAILED` verdict per row. Each row runs in its own transaction through the
  real CRUD service, so a dry run rolls every row back and a commit keeps the passing ones; references
  are names (`schoolName`, ambiguity refused) and a student/lecturer row creates its own account with
  the role fixed per resource. `ImportWorkflowTests` pins all of it (11 tests). (`…`)
- Frontend: `/system/imports` - a CSV is parsed in the browser (`features/imports/csv.ts`, dependency-
  free RFC 4180 with BOM/CRLF, case- and order-insensitive headers, ignored columns reported), checked
  with a dry run, committed with the same rows, and its per-row report downloaded; blank cells are
  omitted so backend defaults apply, `MAX_IMPORT_ROWS` (500) mirrors the server, and a commit
  invalidates `[report.resource]`. The nav entry is registered once in `sidebar-data.ts` and hidden from
  non-`ADMIN` roles, which also lose the controls. `csv.test.ts` covers the codec. (`…`)
- Docs: `specs/10` §8 (catalog, columns per resource, request, report), the §1 exception list,
  `specs/20` (the two non-CRUD controllers, `ImportService`), `specs/30` §Bulk import + folder map,
  `specs/31` §A/§F, `specs/40` (both suites), `specs/00` matrix and out-of-scope note, `README.md`
  §2/§8.9/§11/§12, `AGENTS.md` status and `ROADMAP.md` phase 14 + D10/D11. (`…`)

### Security

- Backend: CSRF double-submit for the SPA - one `CookieCsrfTokenRepository` bean (`XSRF-TOKEN`, not
  `HttpOnly`) shared by the filter chain and `AuthController#csrf`; the chain writes the cookie
  (`SpaCsrfTokenRequestHandler` resolves the token eagerly, so it rides on the `401` too) and the
  endpoint only forces it on a `204`; a `POST`/`PUT`/`DELETE` without the matching `X-XSRF-TOKEN`
  header is a `403`. (`582df98`)
- Backend: a soft delete, a password reset (`POST /api/users/{id}/password`) or a role change ends
  every live session of that account (`SessionRevoker` + `RevokedSessionFilter`); login stores
  `CurrentUser#withoutPassword()` in the session, so the BCrypt hash never reaches the session (or a
  serialised session file) even though the principal still implements `UserDetails` - both pinned by
  `SecurityWorkflowTests`. (`582df98`)
- Backend: no default credentials - the four roles are seeded from `RoleEnum` and the first
  administrator is created only from `APP_BOOTSTRAP_ADMIN_USERNAME` /
  `APP_BOOTSTRAP_ADMIN_PASSWORD`. (`582df98`)
- Backend: `GET /api/auth/me` and `POST /api/auth/logout` are matched before the `ADMIN` write rule, so
  a signed-in `LECTURER`/`STUDENT`/`GUARDIAN` can read its own session and sign out instead of taking a
  `403`. (`582df98`)

### Changed

- Backend + frontend: the class-academic-year concept is dropped (D24) -
  `V7__drop_class_years.sql` copies the class and year onto `student_enrollments` (`school_class_id`,
  `academic_year_id`, `uk_student_academic_year`, duplicate enrolments collapse to the representative,
  then active, then lowest-id row), copies the class onto `class_courses` (`school_class_id`,
  `uk_class_course (school_class_id, course_id)`; a duplicate offering across two years is dropped with
  its attendance sessions/records, coursework and annual results), and drops `class_academic_years`.
  `StudentEnrollmentRequest` names `schoolClassId` + `academicYearId` (`400 "Academic year is outside
  class duration"`, `409` on a second enrolment in one academic year), `ClassCourseRequest` names
  `schoolClassId` (`409 "Course already assigned to class"`), `BulkInvoiceRequest.Selector` carries
  `schoolClassIds` (each class active, on the campus and inside the term's academic year), attendance
  records and coursework results match the enrolment by the session/term's class and year and annual
  exam results by class alone, the "term and course share a year" rule is gone, and `classRepOf` keeps
  the class id with the label `Class - Academic year` (`CurrentUser.RepresentedClass`,
  `serialVersionUID` 5L). The SPA drops `features/class-academic-years/`, the class-years route and tab,
  the dashboard class-year card/chart and `listClassYearOptions*`; enrollments gain Class and Academic
  year pickers and facets, offerings a Class picker and facet, the billing run ticks the campus's
  classes (`classIds` in the URL) and the attendance roster reads the offering's class plus the term's
  academic year. `MigrationDropClassYearsTests` covers V7; `MigrationMergeTests` and
  `MigrationStudyYearTests` target `V6`.
- Backend + frontend: the class year no longer carries a level (D23) -
  `class_academic_years.study_year` and `uk_class_study_year` are gone, `ClassAcademicYearRequest` is
  `schoolClassId` + `academicYearId` and `ClassAcademicYearService` keeps only the class-duration `400`;
  on `/api/class-academic-years` the sortable field is the dotted `academicYear.startDate` (the screen's
  column id and filter key follow) and `/api/class-courses` sorts by `classAcademicYear.schoolClass.name`
  instead of the dropped `classAcademicYear.studyYear`. The class-years screen loses the *Study year*
  column, form field and details row. (e2fe251)
- Backend + frontend: the school office's campus comes from the session on every school-office write
  (D19, second slice of T1c) - `security/SessionCampus` (`own()`, `resolve()`, `requireOwn()`) is the
  one seam and `InvoiceBillingService.campus` now delegates to it; `schoolId` is optional on
  `StudentRequest`, `StaffRequest` and `SchoolClassRequest` (the office's own campus without naming it,
  `403 "A school office writes its own students|staff|classes"` for another campus or an edit of a row of
  another campus, `400 "A student|staff member|class needs a school"` for an office above a school that
  names none); `UserService.applyScope` pins a school office's accounts to its own campus (`403 "A
  school office provisions its own school"`, `400 "A school account needs a school"` for an office above
  a school); `ImportService` resolves each row's `schoolName` the same way, gives the account it creates
  the row's school, and reports a foreign school as one `FAILED` row (`importRow` catches
  `ForbiddenException`). The SPA adds `useOwnSchool()`, a read-only campus line in the student, staff,
  class and user forms, and a `ROLE_OFFICES`-driven scope field in the user form (`Zone` for a zonal
  account, `School` for a school-level one); `SchoolScopeWorkflowTests` adds four cases (81 backend
  tests), plus `student-form-dialog.test.tsx` and `user-form-dialog.test.tsx` (329 frontend tests).
  (e2fe251)

- Frontend: the school office's sidebar is narrowed to its own school's work - under *Academic setup*
  it lists only *Classes* and under *Billing* only *Invoices* and *Payments*, while its people,
  results, users & roles, bulk import, help and settings screens stay and every other role is
  unchanged; `sidebar-data.ts` gains `SENIOR_OFFICES` (super, national, zonal) and
  `SENIOR_OFFICES_AND_LECTURERS` for the national catalogue (zones, schools, programmes, courses,
  academic years & terms, fee types & structures), and `sidebar-data.test.ts` pins the school-office
  URL set (325 frontend tests). (e2fe251)
- Backend + frontend: the billing run bills the caller's own campus (D19, first slice of T1c) -
  `BulkInvoiceRequest.Selector.schoolId` is optional, `InvoiceBillingService.campus(Selector)` takes the
  school from `CurrentUsers` and answers `403 "A school office bills its own school"` for another campus
  (`400 "A billing run needs a school"` when an unscoped office names none), `bill(...)` reports
  `"Student belongs to another school"` as a `FAILED` row so `studentIds` cannot cross campuses;
  `/finance/invoices/billing` reads the campus from `GET /api/auth/me`, drops the school picker for a
  school office, and lists only the class years of the chosen term's academic year (`lookups.ts` gains
  `detail`, `TermOption.academicYearId`, `listClassYearOptionsForSchool(schoolId, academicYearId)`). 64
  backend tests. (`25a8da2`)

- Backend + frontend: the calendar and the price list become national (D13) - `V3__national_calendar_and_price_list.sql`
  merges the per-school rows (academic years by name, oldest wins; fee structures by `(fee_type, currency)`,
  newest wins; colliding terms/class-years dropped with their children and invoices moved to the surviving
  term), drops `school_id` from `academic_years` and `fee_structure`, adds `uk_academic_year_name` and
  `uk_fee_structure_type_currency`; `AcademicYear`/`FeeStructure` and their requests lose `schoolId`, the
  two services key uniqueness on the national pair and answer `409`, the two controllers lose the
  `schoolId` filter, `TermController` loses its `(via academic year)` filter, and the cross-school guards
  in `ClassAcademicYearService`, `SchoolClassService` and `InvoiceService` go with the column;
  `/academics/academic-years` and `/finance/fees/structures` drop the school column, facet and form field.
  `BackendWorkflowTests` gains `keepsTheCalendarAndPriceListNational` and `MigrationMergeTests` seeds a
  pre-V3 database to prove the merge (45 tests). (`25a8da2`)

- Security: the single `ADMIN` gate becomes a writer matrix (D12) - `SecurityConfig` gives every
  resource exactly one writer office (national: zones, roles, academic years, terms, programmes,
  courses, fee types, fee structures; zonal: schools; school: everything that carries a `schoolId`),
  keeps every read open to a signed-in role, delegates `/api/users` to all three offices and **refuses**
  any write it does not list, instead of the old "signed-in may write" fallback. `GET /api/imports`
  stays readable by every role; `POST /api/imports/{resource}` is office-only. (`25a8da2`)

- Frontend: `src/api/client.ts` sets `withCredentials: true`, so the browser attaches the HttpOnly
  `SCHOOLSESSION` cookie and axios echoes `XSRF-TOKEN` as `X-XSRF-TOKEN` on unsafe methods. The API
  now demands a session, so every screen surfaced its `401` until the sign-in route and the guard
  landed (`f3427ac`, above). (`582df98`)
- Docs: `specs/10` §4 error table gained the `400` unreadable-body, `404` unknown-path, `405` and
  `500` rows and lost the "no catch-all" caveat, `specs/20`/`specs/40` describe the catch-all and the
  new test class, `README.md` §8.5 matches it and §6.3 records the no-devtools restart rule (also in
  the `AGENTS.md` commands row), and the backend-test badge is 14. (`720b57a`)

- Docs: `/people/enrollments` matrix rows in `specs/00`, the `student-enrollments` filter row in
  `specs/10` / `README.md` §8.4, the `api/` module list and `parseOptionalEnum` in `specs/30`, the
  test-file lists in `specs/40`, `AGENTS.md` status, `README.md` §2/§12, and `ROADMAP.md` (phase 7
  ticked, the student-loader row retired, D2 updated). (`05e148c`)

- Frontend: module URLs moved under their group - `/schools` → `/academics/schools`,
  `/programmes` → `/academics/programmes`, `/courses` (+ `/courses/offerings`) →
  `/academics/courses` (+ `/academics/courses/offerings`), `/academic-years` (+ `/terms`) →
  `/academics/academic-years` (+ `/academics/academic-years/terms`), `/classes` (+ `/class-years`) →
  `/academics/classes` (+ `/academics/classes/class-years`), `/students` → `/people/students`,
  `/lecturers` → `/people/lecturers`, and `/settings/*` → `/system/settings/*`. No redirects. The
  `ModuleTabs` values, the settings nav and the settings notification link follow the new paths.
  (`5e6844e`)
- Docs: `specs/00` matrix regrouped with a Group column, `specs/30` gained the *Grouped module URLs*
  and *The nav registry* sections (folder map, tests, palette), the `specs/40` test list, the
  add-module playbook (grouped route + registry step), `README.md` status/§5/§12, the `AGENTS.md`
  nav-truth rule and status, and `ROADMAP.md` T6 with decisions D4–D6. (`5e6844e`)
- Docs: `specs/` conventions now name this file as the single home for dated history.
- Frontend: `/students` moved onto the adopted TanStack Table stack - `useReactTable` in manual mode
  (server pagination/sort/filter), URL-derived column filters, and column ids that are the backend
  sort keys. The sort allow-list now lives in `features/students/search.ts` instead of a regex inside
  the route file, so it is unit-tested. (`71f61db`)
- Frontend: option loaders renamed `listSchools`/`listUsers` -> `listSchoolOptions`/`listUserOptions`
  (keys `queryKeys.schoolOptions`/`queryKeys.userOptions`) so a resource module can own
  `listSchools(params)` as the playbook describes. (`0c1b220`)
- Frontend: `useSaveMutation`/`useDeleteMutation` accept `alsoInvalidate` - extra key prefixes to
  invalidate after a write - so a module whose save recalculates another row refreshes it without a
  hand-written `invalidateQueries`; both payment mutations pass `[['invoices']]`, and `payments` plus
  `invoiceOptions` joined `api/query-keys.ts`. Decision D7. (`cd64c9d`)
- Frontend: `knip.config.ts` now ignores only `src/components/ui/**` - `app-title.tsx` and
  `src/tanstack-table.d.ts` are analysed again, so an unused file shows up as an unused file instead
  of living in the ignore list. `specs/30` (folder map, the `getX` rule, the knip row),
  `frontend/AGENTS.md` and the `ROADMAP` getX row follow. (`fd78aec`)
- Repo: `frontend/.github/` speaks for this project instead of the template - `CONTRIBUTING.md` and
  `PULL_REQUEST_TEMPLATE.md` name the five npm gates plus `mvn -B test`, the specs/CHANGELOG rule and
  the generated files that are off-limits, the issue templates lost their `Shadcn-Admin` wording, and
  `ci.yml` runs Node 22 with an npm cache and executes `npm run knip` instead of a commented-out
  `pnpm knip`; `specs/40` records that CI runs the same gates. (`d123f64`)
- Frontend: `RoleEnum` has one frontend source again - `api/auth.ts` declares `ROLE_NAMES` as an
  `as const` array like every other enum and derives `RoleName`, `ROLE_LABELS` and `AuthUser.role`
  from it, so the roles form imports the list instead of restating the four names, its hint borrows
  the same array and the sidebar test's role union reuses `RoleName`;
  `features/roles/schema.test.ts` pins that the form accepts exactly those values. (`a0fbc77`)
- Docs: `specs/31` §D records where a frontend enum lives (in the resource module for a single
  consumer, its own `api/<enum>.ts` when shared) and the order to edit when a value changes, with the
  enum invariant row and the *Never do this* list following; `specs/30` names the one `RoleEnum` list
  in `api/auth.ts`, and `specs/40` lists the new roles schema test. (`a0fbc77`)
- Backend + UI: `status` is optional on the `zones` and `schools` requests — `SchoolRequest`/`ZoneRequest`
  lose their `@NotNull`, and `DomainSupport.statusOrDefault` gives a new row `ACTIVE` while an update
  that says nothing keeps the stored status — so a create form never has to ask. The schools form
  shows its Status select only while editing and sends no status on create (`SchoolInput.status` is
  optional). `specs/11` records the default and
  `BackendWorkflowTests.defaultsAnOmittedStatusAndKeepsTheStoredOne` pins both halves. (`12e31ed`)
- Backend: the writer matrix has one source of truth — `enums/WriteArea.java` names its ten columns
  with the `area:write` strings the SPA receives, `RoleEnum.mayWrite(WriteArea)` says who fills each,
  and `RoleEnum.permissions()` is derived from it, so `GET /api/auth/me` and the filter chain cannot
  disagree. `SecurityConfig` builds every rule with `writers(WriteArea.X)` — the super administrator
  is listed in each column, because Spring's `AuthorizationFilter` *grants* a rule that abstains — and
  derives `OFFICES` from `RoleEnum.isOfficeRole`, so no role is named by hand. `RolePermissionTests`
  covers every column and `SecurityWorkflowTests.theSuperAdministratorWritesEveryColumnOfTheMatrix`
  proves the top row; `specs/10` §7 follows. (`12e31ed`)
- Frontend: `DatePicker` browses a real window (`startMonth`/`endMonth`, a century back by default
  because the picker is used for birth dates) instead of the calendar's default range, fed by
  `lib/dates.ts#calendarWindow({ yearsBack, yearsForward })`; the academic-year and term forms pass
  `calendarWindow({ yearsForward: 10 })`, so the future is no longer hidden and the grid opens on a
  useful year. `dates.test.ts` covers the window. (`12e31ed`)
- Dev only: the `dev` profile seeds a `nationaladmin` login too (`app.seed.national-admin`,
  `DevSeedRunner`), so all seven roles of D16 now have a demo account and the national column of the
  matrix can be tried in the SPA without provisioning one first; it carries no zone and no school, like
  the system account. `BootstrapAdminWorkflowTests` demands all seven roles plus the national
  `permissions` (`zones:write`, `catalogue:write`), and the first-start wording that still called the
  bootstrap administrator "national" (`specs/40`, `README`, `ROADMAP`) names the super administrator.
  (`12e31ed`)

### Removed

- API + schema: `/api/class-academic-years` (controller, service, repository, entity, request, mapper
  branch, `SecurityConfig` matcher and the `classAcademicYearId` filter), the `class_academic_years`
  table and its keys (D24) - the class is the anchor now (`student_enrollments.school_class_id` +
  `academic_year_id`, `class_courses.school_class_id`); the SPA's class-years module, route and
  `features/classes/tabs.ts` go with it.
- API + schema: `study_year` from `class_academic_years` and `studyYear` from the
  `/api/class-academic-years` response and payload (D23) - the level is `student_enrollments.study_year`
  now. (e2fe251)
- API + UI: the `schoolId` filter on `/api/academic-years`, `/api/terms` and `/api/fee-structures`, the
  `schoolId` payload field on academic years and fee structures, and the `school` column/facet/form field
  on the two screens - the calendar and the price list are national (D13), so there is no school to filter
  or pick. `DomainSupport.sameSchool` keeps its two remaining callers (class-course and enrolment). (`25a8da2`)

- Frontend: template leftovers the new table stack made visibly dead - `data-table/bulk-actions.tsx`
  (no bulk endpoints exist) and the duplicated option loaders in `api/students.ts`. (`71f61db`)
- Frontend: inherited `frontend/CHANGELOG.md` - the template's own release notes, not this
  project's history. Its MIT licence notice stays in `frontend/LICENSE`.
- Frontend: template leftovers nothing imported - the brand-icon set and `assets/logo.tsx`,
  `components/learn-more`, `components/long-text`, `components/select-dropdown`,
  `hooks/use-dialog-state`, the unused table mock in `test-utils/`, and the generated primitives
  `alert`/`avatar`/`input-otp`; the exports nothing called (`utils#sleep`,
  `utils#getDisplayNameInitials`, `api/students#getStudent`) went with them, and so did
  `@radix-ui/react-avatar`, `input-otp` and `zustand`, which only dead code (or an unanalysed
  primitive) pulled in. `npm run knip` is green again. (`fd78aec`)
- Repo: the template's `frontend/.github/FUNDING.yml` (it sponsors the template's author) and
  `frontend/.github/ISSUE_TEMPLATE/config.yml` (a link to the template's Discussions) - neither
  describes this project. Its generic `stale.yml` triage workflow is kept. (`d123f64`)
- Frontend: `features/dashboard/components/planned-card.tsx` and `KpiCard`'s `moduleLink` - no sidebar
  entry is a placeholder any more, so nothing rendered them. (`358117d`)

### Fixed

- Frontend: `/academics/schools` hid the school's zone - a school belongs to a zone (D12) and the API has
  always carried it, but `api/schools.ts` dropped the field. `SchoolFields` now has `zone`
  (`Reference | null`) and `SchoolInput` a bare `zoneId`, the dialog gained a zone `Select` fed by
  `listZoneOptions()` (`queryKeys.zoneOptions`, under the `zones` prefix, so a zone write refreshes it)
  that starts on the caller's own zone for a zonal administrator, and the table and details dialog show
  the zone. (`25a8da2`)
- Backend: `GET /api/auth/csrf` sent **two** `Set-Cookie: XSRF-TOKEN` headers - the filter chain
  persists the token when `SpaCsrfTokenRequestHandler` resolves it eagerly, and the endpoint then saved
  a freshly generated one on top. The browser keeps one value while the SPA echoes the other, so the
  next write could 403. The endpoint now resolves the chain's token instead of generating another;
  `csrfEndpointHandsTheSpaAtMostOneTokenCookieAndDocsStayPublic` pins it (verified on a running server:
  one header, not two). (`6b4e5e5`)
- Frontend: the Finance KPI cards did not drill into their lists - the group dashboard passed
  `moduleLink={total.moduleLink}` and dropped `total.to`, so fee-type and fee-structure totals were
  dead ends. Each card now receives `to={total.to}`. (`5a4c232`)
- Backend: every failure now uses the documented `ApiError` body - `ApiExceptionHandler` gained a
  `HttpMessageNotReadableException` handler (`400`, `"Malformed or unreadable request body"`) and a
  catch-all `@ExceptionHandler(Exception.class)` that reuses Spring's `ErrorResponse` status and
  `detail` (unknown path `404`, unsupported method `405`, …) and reports anything unexpected as a
  logged `500` with `"Unexpected server error"`, so clients no longer receive Spring's default error
  body. Covered by `wrapsFrameworkErrorsInTheApiErrorEnvelope()` and the new
  `ApiExceptionHandlerTests` (suite: 14 tests). (`720b57a`)

- Frontend: `/` no longer crashes with "useSidebar must be used within a SidebarProvider" - the
  launcher rendered `ConfigDrawer`, whose Layout section drives the sidebar. `ConfigDrawer` now takes
  `withSidebar` (default `true`) and drops its Layout section and sidebar reset when it is false;
  `LauncherLayout` renders `<ConfigDrawer withSidebar={false} />`. Covered by two browser cases in
  `config-drawer.test.tsx`. (`7a1ebdd`)
