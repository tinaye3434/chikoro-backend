# Implementation roadmap

Sequence and progress for the remaining build. This file owns **order and status** only:

- what is true now → [`specs/00-domain-and-scope.md`](specs/00-domain-and-scope.md) (module status matrix, enforced rules)
- what landed when → [`CHANGELOG.md`](CHANGELOG.md)
- how to build a phase → [`specs/playbooks/add-frontend-module.md`](specs/playbooks/add-frontend-module.md) and [`specs/playbooks/add-backend-resource.md`](specs/playbooks/add-backend-resource.md)

Last updated: 2026-12-21

## How to use this file

- A phase is `[x]` only when every box under [Per-phase exit criteria](#per-phase-exit-criteria) holds, not when the code merely compiles.
- Ticking a box also means flipping the `specs/00` matrix row, the `README.md` §2 and §12 rows, and adding a `CHANGELOG.md` line (hard rules 8 and 9 in [`AGENTS.md`](AGENTS.md)).
- Renumbering is fine before a phase starts; once a phase is `[x]` its number stays.
- Bump `Last updated` in the same edit as the box you ticked.

## Legend

| Mark | Meaning |
| --- | --- |
| `[x]` | Done — gates green, committed |
| `[~]` | Partly done; the notes say which half |
| `[ ]` | Not started |
| `[?]` | Blocked by an entry under [Open decisions](#open-decisions) |

## Progress at a glance

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Shared frontend list foundation (`lib/list-search`, `hooks/use-server-sort`, `components/crud`) | `[x]` |
| 1 | `/schools` | `[x]` |
| 2 | `/programmes` and `/courses` catalogue half | `[x]` |
| 3 | `/academic-years`: academic years and terms | `[x]` |
| 4 | `/classes`: classes and class-academic-years | `[x]` |
| 5 | `/lecturers` | `[x]` |
| 6 | `/courses` second half: class-course offerings | `[x]` |
| 7 | `/people/enrollments` | `[x]` |
| 8 | `/people/attendance`: sessions and records | `[x]` |
| 9 | `/people/results`: coursework and annual exam | `[x]` |
| 10 | `/finance/fees`: fee types and fee structures | `[x]` |
| 11 | `/finance/invoices`: invoices and line items | `[x]` |
| 12 | `/finance/payments` | `[x]` |
| 13 | `/system/users-and-roles` | `[x]` |
| 14 | `/system/imports`: CSV bulk import (dry run → commit) | `[x]` |
| 17 | National calendar and national price list (D13): `academic_years` and `fee_structure` drop `school_id` | `[x]` |
| 19 | Invoice billing run (D19): `POST /api/invoices/bulk` and `/finance/invoices/billing` | `[x]` |
| 20 | `lecturers` → `staff` with a `type` (D20) and the `/academics/zones` screen | `[x]` |
| 21 | Zone-to-school mapping (D21): `PUT /api/zones/{zoneId}/schools/{schoolId}`, `?zoneId=` on `/api/schools`, the *Schools in this zone* dialog | `[x]` |
| 22 | A student/staff record provisions its own sign-in account (D22): optional `userId`, derived username + `password@123`, no account picker | `[x]` |
| 23 | The study year moves from the class year to each enrolment (D23): `V6`, `student_enrollments.study_year`, mixed levels in one class year | `[x]` |
| 24 | The class-academic-year concept is dropped (D24): `V7`, enrolment names class + year, offering keyed on (class, course), `schoolClassIds` in the billing selector | `[x]` |
| 25 | Timeless classes (D25): `V8`, annual enrolments + term placements, term-scoped offerings and annual enrolment/course exam results | `[x]` |
| 26 | Programme-neutral classes (D26): `V9`, programme stays on annual enrolment, mixed-programme term placements | `[x]` |
| 27 | Continuous programme enrollment and class history (V10), annual result progression and correction review (V11) | `[x]` |
| 28 | Invoice line quantities for manual invoices and bulk billing (V12) | `[x]` |
| 29 | Role dashboards with scoped summaries and register shortcuts for all seven roles | `[x]` |
| T1 | Authentication and role enforcement | `[~]` |
| T2 | Dashboard aggregates beyond per-resource counts | `[ ]` |
| T3 | Invoice envelope decision | `[x]` |
| T4 | Reporting: transcripts, statements, PDFs | `[ ]` |
| T5 | Restore, bulk and cursor paging | `[~]` (imports, billing and enrollment runs done) |
| T6 | Grouped navigation shell: `/` launcher, per-group sidebars and dashboards | `[x]` |
| O1 | Flyway baseline for the local MariaDB | `[ ]` |

## Completed phases

Routes were regrouped by T6; the URLs quoted in phases 3–6 are the ones those phases shipped at the
time.

### Phase 0 — shared frontend list foundation

`lib/list-search.ts`, `hooks/use-server-sort.ts`, zero-based `useTableUrlState`, the `pageSizes` and `showSearch` props on the data-table components, `components/crud/*` and `api/lookups.ts`. Commit `71f61db`.

### Phase 1 — `/schools`

Plain-module reference: URL-owned paging and `name`/`status` sort, status badges, CRUD through the CRUD shell, a zod form with an optional email, and no faceted filter because the resource declares none. Commit `0c1b220`.

### Phase 2 — `/programmes` and `/courses` (catalogue half)

`/programmes` is full CRUD with a numeric `durationYears`; `/courses` covers `/api/courses` (`code`/`name`) only. A duplicate `code` returns `409` with a string message and no `fieldErrors`, so the dialogs render it as a form root error. `/api/class-courses` is deferred to phase 6. Commits `84542a2`, `c87280c`.

### Phase 3 — `/academic-years`

Academic years plus their terms, the first two-resource entry. Backend: `academicYearId` joins `QueryParameters` and `BaseCrudController.list(...)` and `TermController.Filter` applies it, covered by `filtersTermsByAcademicYear()`. Frontend: `lib/dates.ts` (+ tests), an optional `disabled` predicate on `DatePicker`, `components/crud/module-tabs.tsx`, `api/academic-years.ts` / `api/terms.ts`, `listAcademicYearOptions`, and the `features/academic-years/` + `features/terms/` folders on sibling routes `/academic-years` and `/academic-years/terms`. Decisions D1 (sibling routes + shared tabs) and D2 (per-phase filters) are recorded below. Commit `5137d11`.

### Phase 4 — `/classes`

Classes plus the class-academic-year rows that put them into a year. Backend: `schoolClassId` joins `QueryParameters` / `BaseCrudController.list(...)` and `ClassAcademicYearController` filters `schoolClass.id` plus the shared `academicYearId`, covered by `filtersClassAcademicYearsByClassAndYear()`. Frontend: `api/school-classes.ts` / `api/class-academic-years.ts`, `listProgrammeOptions` / `listSchoolClassOptions`, and the `features/classes/` + `features/class-academic-years/` folders on `/classes` and `/classes/class-years` behind the same `ModuleTabs` convention. Commit `229c85d`.

### Phase 5 — `/lecturers`

A plain module (no backend change): `/api/lecturers` with `firstName`/`lastName`/`email` sort and a school facet, a nullable `gender` select (`M`/`F`/not specified), user + school pickers, and the duplicate-user `409` rendered as a form root error. Commit `23ead3e`.

### Phase 6 — `/courses` second half (class-course offerings)

Offerings on `/courses/offerings`. Backend: `classAcademicYearId`, `courseId` and `lecturerId` join the shared signature, `ClassCourseController` applies them plus `schoolId`/`classCourseId`, and `sortableFields()` allow-lists three **dotted** keys (`course.name`, `lecturer.lastName`, `classAcademicYear.studyYear`) — proven end-to-end by `filtersAndSortsClassCoursesByYearCourseAndLecturer()`, which retired the JPA-risk item. Frontend: `SORT_PATTERN` accepts dotted keys, `api/lookups.ts` gained a composite `label` callback plus the course/lecturer/class-year loaders, and `features/class-courses/` sits on `/courses/offerings` behind the same `ModuleTabs` strip as `/courses`. Commit `d785610`.

### Phase 7 — `/people/enrollments`

Student enrolments on `/people/enrollments`. Backend: `classAcademicYearId` joins the filter signature and `StudentEnrollmentController` applies it beside `schoolId`/`studentId`/`status`, covered by `filtersStudentEnrollmentsByClassYear()` (the D2 recipe). Frontend: `api/student-enrollments.ts`, `parseOptionalEnum` in `lib/list-search.ts` (an unset `status` facet must stay unset, not fall back), `listStudentOptions()` with a composite `number · name` label (retires the first row of *Reusable pieces still unbuilt*), and `features/enrollments/` with student / class-year / status facets and `ENROLLED`/`COMPLETED`/`WITHDRAWN` badges. The `student` and `classAcademicYear` columns are unsortable because the API sorts columns, not joins; the form sends today's date and `ENROLLED` by default and renders the out-of-year `400` and duplicate `409` as root errors. The people dashboard counts enrolments and drops that planned card.

### Phase 8 — `/people/attendance`

Sessions and their per-student records on sibling routes `/people/attendance` and
`/people/attendance/records`, the first master-to-detail pair. No backend change: the
session-inside-term rule, the `schoolId`/`termId`/`classCourseId` and
`schoolId`/`studentId`/`attendanceSessionId`/`status` filters and the `sessionDate`/`status` sorts already
existed — `attendanceSessionLifecycle()` in the workflow suite now covers them end to end (16 backend
tests). Frontend: `api/attendance-sessions.ts` / `api/attendance-records.ts`, `parseOptionalBoolean` in
`lib/list-search.ts` (+ tests) so an unset `?status=` stays unset, `listTermOptions` /
`listClassCourseOptions` / `listAttendanceSessionOptions` in `api/lookups.ts`, and the
`features/attendance-sessions/` + `features/attendance-records/` folders. Session rows expose a
**roster** dialog that resolves the class from the session's `classCourseId`, lists the `ENROLLED`
students of that class-year and saves each mark as its own record (bulk marking stays out of scope); the
records table labels the bare `attendanceSessionId` through `sessionLabels`. Column ids equal the backend
sort keys, so the `classCourse`, `term` and `student` joins are unsortable. `/people/results` is now the
last People `ComingSoonPage`. Commit `30f329c`.

### Phase 10 — `/finance/fees`

Fee types and fee structures on sibling routes `/finance/fees` and `/finance/fees/structures`. No
backend change: `/api/fee-types` (no filter; `code`/`name` sort) and `/api/fee-structures`
(`schoolId` filter; `amount`/`currency` sort) already existed, with the duplicate-code and
duplicate-`(school, feeType, currency)` `409`s and `amount` on
`@DecimalMin(value = "0", inclusive = false)`. Frontend: `api/fee-types.ts`, `api/fee-structures.ts`,
a shared `api/currency.ts` and `listFeeTypeOptions()`; `features/fees/` for the tab strip plus the
`amount`/`currency` zod fields both schemas reuse; `features/fee-types/` (`code,asc` default, no
facet — the endpoint has none) and `features/fee-structures/` (a school facet on `?schoolId=`,
`amount,asc` default, amount and currency in separate sortable cells, both references rendered from
the response so no lookup map is needed). `lib/money.ts` formats amounts with two decimals and the
ISO code, because `ZWG` has no stable symbol. The finance dashboard counts both resources and drills
into both routes, leaving invoices and payments as planned cards. Commits `62d628c`, `ae0741e`,
`fb989ee`.

### Phase 9 — `/people/results`

Coursework and annual exam results on sibling routes `/people/results` and
`/people/results/annual-exams` — two **independent** resources rather than a master and its detail, so
nothing links the two pages. No backend change: the `mark`/`maxMark`/`status` sorts, the
`schoolId`/`studentId`/`termId`/`classCourseId`/`status` filters (annual exams without `termId`) and the
`ResultSupport` rules (`0 <= mark <= maxMark`, `maxMark > 0`, `status` derived) already existed.
Frontend: `api/coursework-results.ts`, `api/annual-exam-results.ts` and a shared `api/result-status.ts`;
`features/results/` for the tab strip, the `RESULT_STATUS_LABELS`/`formatMark` helpers (+ tests) and the
`mark`/`maxMark` zod fields both schemas reuse; `features/coursework-results/` and
`features/annual-exam-results/` with student / offering / term / result facets, a `mark,desc` default
sort, `PASS`/`FAIL` badges and forms that never send the derived status (so the duplicate `409` and the
not-enrolled `400` render in the root slot). Rows keep a bare `classCourseId`, labelled through a
`classCourseLabels` map built from `listClassCourseOptions()`. The people dashboard counts both
resources, so the group has no `ComingSoonPage` left. Commits `22c4a3f`, `dd087f8`, `c3a6feb`.

### Phase 11 — `/finance/invoices`

Invoices with their line items on `/finance/invoices`, the first module whose rows have no `fields`
wrapper and the first editable nested collection. No backend change: `/api/invoices` already filters
`schoolId`/`studentId`/`termId`/`status`, sorts `invoiceNumber`/`totalAmount`/`amountPaid`/`balance`/
`status`, and derives the number, the totals and the status in `InvoiceService` + `InvoiceTotals`
(`recalculatesInvoicesWhenPaymentsChangeOrMove()`, `excludesPendingPaymentsAndProtectsPaidInvoiceCurrency()`
and `serializesConcurrentCompletedPayments()` cover the rules). Decision D3 keeps `InvoiceResponse` as
the one documented exception, so `api/invoices.ts` declares the flat `Invoice` type by hand (no
`fields`, no `getInvoice`, and `GET /{id}/items` is left unmodelled because every row carries its
items) while `api/invoice-status.ts` holds `INVOICE_STATUSES` beside `currency.ts`. Frontend:
`features/invoices/` adds a `createdAt,desc` default sort (the `INV-` suffix is a random slice, not a
sequence), four facets
(school / student / term / status) over the columns the toolbar needs, and a details dialog that
renders the lines through the new `children` slot on `RecordDetailsDialog`. The form is the
`useFieldArray` reference: rows of `feeTypeId` + `amount` with add/remove, a live `formatMoney()` total
the server recomputes, `items[i].field` server errors rewritten to react-hook-form paths, and the
total-below-payments / locked-currency `400`s plus the unknown-student/term/fee-type `404`s in the
root slot. The finance dashboard counts invoices, drills into all three routes and keeps only payments
as a planned card. Commits `ca6b07f`, `a3f0a47`, `5a4c232`.

### Phase 12 — `/finance/payments`

Payments on `/finance/payments` plus the invoice → payments drill-down: the first module that names its
parent row through an option loader, and the first write that recalculates another resource. No backend
change: `/api/payments` already filters `schoolId`/`invoiceId`/`status`, sorts
`receiptNumber`/`amount`/`status`, generates `RCT-XXXXXXXX` when the receipt is blank, and recalculates
the parent invoice under a row lock (`recalculatesInvoicesWhenPaymentsChangeOrMove()`,
`excludesPendingPaymentsAndProtectsPaidInvoiceCurrency()` and
`serializesConcurrentCompletedPayments()` cover the rules). `PaymentResponse` carries `invoiceId` as a
**bare id**, so `api/payments.ts` models the envelope while `api/invoices.ts` gained `InvoiceOption` +
`listInvoiceOptions()` — keyed under `['invoices']` on purpose, so a payment save refreshes the labels.
`features/payments/` holds the search contract (`invoicePaymentsSearch(invoiceId)` builds a whole
`PaymentSearch`, because the typed `Link` must name every required param), the schema with
`PAYMENT_STATUS_LABELS`, the table (invoice, receipt, amount, status, currency) with
school/invoice/status facets — the invoice chip synthesises a `{ label: 'Invoice #N' }` option when
`?invoiceId=` falls outside the 100-row option window — and the form whose picker holds the bare id and
whose exceeds-the-invoice-total `400`, duplicate-receipt `409` and unknown-invoice `404` land in the
root slot. `useSaveMutation`/`useDeleteMutation` gained `alsoInvalidate`, wired as `[['invoices']]` on
both payment mutations so `amountPaid`/`balance`/`status` update on `/finance/invoices` with no reload.
The invoice table grew a `Receipt` row action that deep-links into the filtered list, the payment form
opens on that invoice already selected, and the finance dashboard counts payments and dropped its last
`planned-card`. Commits `cd64c9d`, `e2e49f6`, `8b38d01`, `601173a`. Verified end to end in a real
browser on 2026-12-08: invoice row → `Receipt` → `/finance/payments?invoiceId=…` with the chip and an
empty list → `Add payment` with the invoice already selected and the live balance under the amount →
save → the new receipt and `amountPaid`/`balance`/`status` (`Partly paid`) on `/finance/invoices`
without a reload → deleting the payment put all three back to `0.00`/`100.00`/`Unpaid`. No console
errors.

### T6 — grouped navigation shell

The app moved from flat module URLs to four groups: `/` is a sidebar-free launcher
(`LauncherLayout` + `features/dashboard/launcher.tsx`), and `GroupLayout` mounts the sidebar per group
(`/academics`, `/people`, `/finance`, `/system`, each with its own dashboard and `$module`
`ComingSoonPage` inside the shell). `components/layout/data/sidebar-data.ts` became the single nav
registry (`moduleGroups`, `moduleGroupById`, `navByGroup`, `moduleTitle`) consumed by `AppSidebar`,
`CommandMenu`, the launcher and the dashboards. Dashboards count real rows with
`api/dashboard.ts#countResource` (`page=0&size=1` → `totalElements`) and render unbuilt modules as
`planned-card`s; the template's fake-data dashboard components were deleted. No redirects: the old
flat URLs are gone. Decision D6 records the group map. Commit `5e6844e`.

### Phase 20 — `staff` (the `lecturers` rename) and `/academics/zones` ✅

Two drifts closed in one batch. **Staff (D20):** `lecturers` described teachers only, while the school
office, the accountant, the librarian and the support staff had nowhere to live — and `specs/10` §7 had
already promised `/api/staff/**`. `V5__staff_and_staff_type.sql` renames the table (a rename, so every
id, `user_id` and `class_courses.lecturer_id` follows) and adds
`type ENUM('ACCOUNTANT','ADMINISTRATOR','LECTURER','LIBRARIAN','SUPPORT') NOT NULL DEFAULT 'LECTURER'`;
`Staff`/`StaffRequest`/`StaffService`/`StaffController` replace the five `Lecturer*` classes, `staffType`
joins the shared filter signature, and `ClassCourseService` refuses any row that is not a `LECTURER`
(`400`) because the marks of a course belong to whoever teaches it (D16). `EntityMapper` emits a `staff`
row with `type`; `CurrentUser`/`AuthUserResponse` carry `staffId` instead of `lecturerId`
(`serialVersionUID` 4, so an old session re-logs in); the import target is `staff` and still creates
`LECTURER` rows only, because the account role is fixed per resource and handing out another one is
provisioning, not a spreadsheet. The SPA follows: `api/staff.ts` (+`STAFF_TYPES`/`STAFF_TYPE_LABELS`),
`features/staff/` (a required `type` select, a `Type` facet and a `type` sort), `/people/staff` in the
nav registry and the People dashboard, and `listStaffOptions()` filtering `staffType=LECTURER` so the
offering form cannot pick an accountant.

**Zones:** `/api/zones` already existed (D12, national writes it) with no screen, and a school can name
one. `api/zones.ts` + `features/zones/` copy the plain national module (`/academics/academic-years`
shape): no filter, `name`/`status` sort, the status select only while editing, `<Can permission='zones:write'>`
on the row actions and `alsoInvalidate: [['schools']]` on both mutations, because a school row shows its
zone. The sidebar entry sits in *Academic setup* above Schools.

Gates: `mvn -B test` 74 green (two new tests: the `staffType` facet and the teaching rule, and an
imported staff row is a lecturer with a lecturer account), `npm run lint`/`format:check`/`test` (319
tests)/`build`/`knip` green. Specs `00`, `10`, `11`, `20`, `21`, `30`, `31`, `40` and `README` follow.

### Phase 21 — Zone-to-school mapping (D21) ✅

A school can already name a zone (`SchoolRequest.zoneId`), but the national office — which owns the
zones — could not put a school in one, and `/academics/zones` could not show or change a zone's
schools. The mapping became its own writer column: `WriteArea.ZONE_SCHOOLS` (`zone-schools:write`),
granted to `NATIONAL_ADMIN` and `ZONAL_ADMIN` (the super administrator fills every column) and read by
`SecurityConfig` on `PUT /api/zones/{zoneId}/schools/{schoolId}` **before** the national-catalogue
rule, whose `/api/zones/**` pattern would otherwise refuse the zonal office. The command has no body,
is idempotent, answers the school's `ResourceResponse`, and is a `404` for an unknown or soft-deleted
zone or school (`SchoolService.assignZone`, `ZoneSchoolController`). `?zoneId=` joined the shared list
signature and `SchoolController.specification()` applies it, so a zone's members are one page of
`GET /api/schools`. The SPA adds a `School` row button on `/academics/zones` (not `<Can>`-wrapped:
reads are open) that opens *Schools in this zone*: the members, and — for `zone-schools:write` — a
picker of the schools not yet in the zone (`features/zones/school-assignment.ts`,
`zone-schools-dialog.tsx`), invalidating `['schools']` after the assignment.

**Sidebar follow-up:** the school office's sidebar is narrowed to its own school's work — *Classes*
under *Academic setup*, *Invoices* and *Payments* under *Billing* — while its people, results, users &
roles, bulk import, help and settings screens stay; the national catalogue (zones, schools, programmes,
courses, academic years & terms) and the price list are listed for the three offices above a school
only (`SENIOR_OFFICES` / `SENIOR_OFFICES_AND_LECTURERS` in `sidebar-data.ts`; the other roles are
unchanged). Navigation only: reads stay open and the server matrix is untouched.

**The campus comes from the session on every school-office write (T1c, slice 2).** Slice 1 covered the
billing run; the rest of the school office's write surface now reads its campus the same way through one
seam, `security/SessionCampus` (`own()`, `resolve(requested, refusal)`, `requireOwn(currentId,
refusal)`), which `InvoiceBillingService.campus` delegates to. `schoolId` is optional on
`StudentRequest`, `StaffRequest` and `SchoolClassRequest`, and each service fills it from the session —
the office's own campus without naming it, a `403` (`"A school office writes its own students|staff|
classes"`) for another one and the same `403` for an edit of a row that already sits in another campus,
and a `400` (`"A student|staff member|class needs a school"`) for an office above a school that names
none. `UserService.applyScope` does the same for the `SCHOOL` branch (`"A school office provisions its own
school"`, `400 "A school account needs a school"`), so a school office's accounts land on its campus
instead of on no school, while the zonal branch is untouched. `ImportService` resolves a row's
`schoolName` through `SessionCampus` and hands the resolved id to both the profile and the account it
creates; a foreign `schoolName` is one `FAILED` row, and `importRow` catches `ForbiddenException` so it
reports the row instead of crashing the file. The SPA follows: `useOwnSchool()` in
`features/auth/queries.ts` (the probe's `school`), a read-only campus line in the student, staff and
class dialogs instead of the `Select`, and the user form's scope field driven by `ROLE_OFFICES` (role →
office, mirroring `RoleEnum.office()`): `Zone` for a zonal account, `School` (or the locked campus) for a
school-level one, none for the offices above, with `UserInput` gaining `zoneId`/`schoolId` and
`UserFields` `zone`/`school`. Reads stay open — lists and the `School` facet still show every campus —
which is the next T1c slice.

Gates: `mvn -B test` 81 green (the four new `SchoolScopeWorkflowTests` cases), `npm run
lint`/`format:check`/`test` (329 tests in 48 files)/`build`/`knip` green (the new
`student-form-dialog.test.tsx` and `user-form-dialog.test.tsx`; `sidebar-data.test.ts` pins the school
office's narrowed URL set). Specs `10`, `11`, `20`, `30`, `31`, `40`, `README` and `AGENTS.md` follow.

### Phase 22 — a student/staff record brings its own account (D22) ✅

A student or a staff member could not be created without an existing login, so `/people/students` and
`/people/staff` opened with an account picker over every user of every campus — friction for the school
office and an easy way to attach the wrong person to the wrong account. `StudentRequest.userId` and
`StaffRequest.userId` are now optional: left out, `StudentService`/`StaffService` call
`UserService.createPersonAccount(firstName, lastName, role, schoolId)` **inside the same transaction**,
after `SessionCampus` resolved the campus, so a `400`/`403` refused profile leaves no account behind.
The username is `personUsername` (first initial + surname, lower-cased, letters and digits only, `2`,
`3`, … appended when the name is taken), the initial password the `INITIAL_PERSON_PASSWORD` constant
`password@123` (BCrypt-hashed, never returned), the role `STUDENT` for a student and `LECTURER` for
every `StaffType` (the importer's rule, D20), the campus the profile's. An explicit `userId` still links
that existing account and an edit that names none keeps the account already attached, so an existing
record never gains a second login; `POST /api/students` / `POST /api/staff` answer the account as
`fields.user` (`Ref` → username). The SPA drops the picker from both dialogs and from `api/lookups.ts`
(`listUserOptions()` and `queryKeys.userOptions` are gone): create shows the credentials the server
will derive (`PERSON_INITIAL_PASSWORD` mirrors the constant) and edit shows "Signs in as …", pointing
at `/system/users-and-roles` for a reset. The importer is unchanged — its `username`/`password`
columns still carry the credentials.

Gates: `mvn -B test` 82 green (`SchoolScopeWorkflowTests.aPersonRecordProvisionsItsOwnAccount`),
`npm run lint` (0 errors)/`format:check`/`test` (334 tests in 49 files)/`build`/`knip` green (the new
`staff-form-dialog.test.tsx`, the rewritten `student-form-dialog.test.tsx`). Specs `10`, `11`, `20`,
`30`, `31`, `40`, `README`, `CHANGELOG`, `AGENTS.md` follow.

### Phase 23 — the study year moves to the enrolment (D23) ✅

A class-academic-year carried one `study_year`, so every student of a class year was assumed to sit at
the same level — and `uk_class_study_year` even forbade one class from appearing twice at one level. D23
moves the level down to the row that is per student: `V6__enrollment_study_year.sql` adds
`student_enrollments.study_year` (`INTEGER NOT NULL DEFAULT 1`, backfilled from the class year, the
temporary default dropped, `CHECK (study_year >= 1)`), then drops `uk_class_study_year` and
`class_academic_years.study_year`. `ClassAcademicYearRequest` is two ids; `StudentEnrollmentRequest`
carries `studyYear` (`@NotNull @Min(1)`, above the programme's `durationYears` is one `400 "Study year
exceeds programme duration"`) and `/api/student-enrollments` sorts by it. The two resources that lost a
sortable field gained one on their relation: `/api/class-academic-years` sorts by the dotted
`academicYear.startDate` and `/api/class-courses` by `classAcademicYear.schoolClass.name` (a depth-3
path through `schoolClass`). The SPA follows: the class-years table loses the Study year column, its
column and filter key move to `academicYear.startDate`, and the form is two pickers; the enrollments
table gains a sortable Study year column, the form a required level (default 1) and the details dialog
a row; the class-year option label is `Class · Year`.

Gates: `mvn -B test` 84 green (`BackendWorkflowTests.placesEachStudentAtItsOwnStudyYear`,
`MigrationStudyYearTests`, `MigrationMergeTests`), `npm run lint` (0 errors)/`format:check`/`test`
(334 tests in 49 files)/`build`/`knip` green. Specs `00`, `10`, `11`, `21`, `31`, `README`,
`CHANGELOG`, `AGENTS.md` follow.

### Phase 24 — the class-academic-year concept is dropped (D24) ✅

A class was reachable only through a `class_academic_years` row, so adding a class meant adding a class
year first, an offering could not exist without one, and every session, result and invoice hung off it —
while the class itself already carried the range it runs (`startAcademicYear`..`endAcademicYear`) and its
programme. D24 makes the class the anchor:

- `V7__drop_class_years.sql` copies the class and year onto `student_enrollments`
  (`school_class_id`, `academic_year_id`, `fk_enrollment_class`, `fk_enrollment_academic_year`,
  `uk_student_academic_year (student_id, academic_year_id)`), copies the class onto `class_courses`
  (`school_class_id`, `fk_class_course_class`, `uk_class_course (school_class_id, course_id)`) and drops
  `class_academic_years`. Two rows can collide after the collapse: a duplicate enrolment keeps the
  representative row, then the active one, then the lowest id; a duplicate offering (same class and
  course in two years) keeps the oldest and drops the loser with its attendance sessions/records,
  coursework and annual results — the deterministic V3 merge rule. `MigrationDropClassYearsTests` seeds a
  `V6` database and proves both; `MigrationMergeTests` and `MigrationStudyYearTests` now target `V6`.
- `ClassAcademicYear` (entity, repository, service, controller, request, mapper branch) is gone, and so is
  `/api/class-academic-years` in `SecurityConfig`. `StudentEnrollmentRequest` names `schoolClassId` +
  `academicYearId` (`400 "Academic year is outside class duration"` when outside the class range, `409`
  on a second enrolment in one academic year); `ClassCourseRequest` names `schoolClassId` (`409 "Course
  already assigned to class"`); `BulkInvoiceRequest.Selector` carries `schoolClassIds`, each class
  checked active, on the campus and running the term's academic year (`InvoiceBillingService`).
  Attendance records and coursework results match the enrolment by the session/term's class and
  academic year; annual exam results by the class alone; an attendance session no longer has to share
  an academic year with its offering, because the offering has none. `classRepOf` entries keep the class
  id with the label `Class - Academic year` (`CurrentUser.RepresentedClass`, `serialVersionUID` 5L).
- The SPA loses `features/class-academic-years/`, the `/academics/classes/class-years` route and
  `features/classes/tabs.ts`, the dashboard's class-year card and chart (replaced by offerings per
  class), and `listClassYearOptions*`; enrollments gain Class and Academic year pickers and facets,
  offerings a Class picker and facet, and the billing run ticks the campus's classes
  (`classIds` in the URL). The attendance roster reads the offering's class and the term's academic year
  (`getClassCourse` + `getTerm`).

Gates: `mvn -B test` 85 green (`BackendWorkflowTests`, `BulkBillingWorkflowTests`,
`MigrationDropClassYearsTests`), `npm run lint` (0 errors)/`format:check`/`test` (329 tests in 48
files)/`build`/`knip` green. Specs `00`, `10`, `11`, `20`, `21`, `30`, `31`, `40`, `README`,
`CHANGELOG`, `AGENTS.md` follow.

## Remaining screens

None: phase 13 was the last `ComingSoonPage` behind a sidebar entry. The catch-all
`frontend/src/routes/_authenticated/system/$module.tsx` stays for `/system/help-center`, which is a
template page by design. Phase 14's `/system/imports` is a real route of its own
(`routes/_authenticated/system/imports/index.tsx`) because it is not a paged list.

### Phase 13 — `/system/users-and-roles` ✅

Users on `/system/users-and-roles` and roles on `/system/users-and-roles/roles`, with no backend
change: `/api/users` (no filter; sort `username`) already returns `role` as a `Reference`, so a row can
name and pre-select its role without a probe, and `/api/roles` (no filter; sort `name`) already rejects
a non-`RoleEnum` name with `400` and a duplicate with `409`. `api/users.ts` types `password` as optional
— write-only, required on create, blank on edit keeps the stored hash — and the reset is its own
mutation (`POST /api/users/{id}/password` → `204`) behind `features/users/reset-password-dialog.tsx`,
because it ends that account's sessions. `features/roles/` offers the four canonical names as a
`Select` instead of free text, so `RoleService.canonicalName` can never be tripped by a typo. The
system dashboard counts users and roles, and both cards now drill into their lists; `PlannedCard` and
`KpiCard`'s `moduleLink` were deleted because nothing is planned any more. Commits `…`.

### Phase 14 — `/system/imports` ✅

The end of the module pattern: one screen that is not a paged list. Backend first —
`GET /api/imports` returns an `ImportCatalog` (per resource: columns, type, required, allowed values,
blank-cell default) and `POST /api/imports/{resource}` takes rows of **text** cells plus `dryRun` and
answers an `ImportReport` with one verdict per row (`VALID` / `CREATED` / `FAILED` + `message` +
`fieldErrors`). Each row runs in its own transaction through the real CRUD service, so a dry run rolls
every row back and a commit keeps the passing ones; references are names (`schoolName` resolved
case-insensitively, ambiguity refused) and a person row creates its account with the role fixed per
resource, so no import can grant another role. `ImportWorkflowTests` (11 tests) pins all of it, and
`specs/10` §8 is the contract.

Frontend: `features/imports/` parses the CSV **in the browser** (`csv.ts`, dependency-free RFC 4180,
BOM/CRLF, case- and order-insensitive headers, ignored columns reported), so the server never takes a
file. `use-import-mutation.ts` is one mutation for both halves because the report has the same shape:
"Check file" posts `dryRun: true`, and "Import N valid rows" stays disabled until that dry run answers
and then posts the identical rows with `dryRun: false`. Blank cells are omitted so backend defaults
apply; `rowNumber` is the file line, so the preview, the badges and the downloaded report
(`reportRows()`) all point at the line to fix; `MAX_IMPORT_ROWS` (500) mirrors the server's limit. A
commit invalidates `[report.resource]`, so a list opened next is fresh. The nav entry
(`/system/imports`, `Upload`, the three office roles) is in the one registry, and `useCan('imports:write')` hides the file input
and both buttons from every other role while the server still answers `403`.

Open sub-decisions, deliberately not built and written up as [D10](#d10--import-screen-route-guard-and-manual-column-mapping):
an explicit `<Can permission='imports:write'>` route wrapper (the sidebar hides the entry and the `POST` is office-only, so
a hand-typed URL shows a disabled screen rather than a block) and manual header→column mapping (the
catalog's names are matched automatically and an unknown header is reported as ignored). Commits `…`.

### Phase 17 — national calendar and national price list ✅

Decision D13, built last because it changes the shape of two frozen tables. `V3__national_calendar_and_price_list.sql`
does the whole thing: it first **merges** the per-school rows it inherits (academic years by name keeping
the oldest, fee structures by `(fee_type, currency)` keeping the newest, colliding terms/class-years
dropped with their children, invoices moved to the surviving term so money is never lost), then drops
`school_id` from both tables and adds `uk_academic_year_name` / `uk_fee_structure_type_currency`. The
merge only has work to do on a pre-V3 database, and its rule is written up in `specs/21`.

Backend: `AcademicYear` and `FeeStructure` lose their `school` (and `EntityMapper` its `school` field), the
two requests lose `schoolId`, the two services key their uniqueness on `name` / `(feeTypeId, currency)`
with a clean `409`, and the two controllers lose the `schoolId` filter. Because a term no longer reaches a
school, `TermController` drops that filter too and the cross-school guards in `ClassAcademicYearService`,
`SchoolClassService` and `InvoiceService` disappear rather than always passing. Both resources were
already in `SecurityConfig`'s national catalogue, so no writer rule changed. Frontend: the two api
modules, schemas, form dialogs, columns, pages and search parsers lose the school dimension, and
`/academics/academic-years` and `/finance/fees/structures` now render the toolbar with column visibility
only (the `/academics/programmes` shape). `BackendWorkflowTests` gained
`keepsTheCalendarAndPriceListNational` and `MigrationMergeTests` migrates a seeded pre-V3 database to
prove the merge rule (45 tests green); `specs/00`, `10`, `11`, `20`, `21`, `30`, `40` and `README.md`
§1/§2/§8.4 follow.

### Phase 18 - seven roles, one dashboard shell 🚧

Decisions D16, D17 and D18. **18a is done**: `RoleEnum` is seven roles in four offices;
`V4__super_admin_and_class_rep.sql` inserts `SUPER_ADMIN`/`CLASS_REP`, retires `GUARDIAN` with the
accounts that held it and adds `student_enrollments.class_representative`; `SecurityConfig` re-cuts the
writer matrix (roles super only, the national catalogue super + national, schools super + zonal, the
people and the money super + school, sessions super + school + lecturer, records those three +
`CLASS_REP`, and marks super + lecturer); `RolesBootstrap` keeps a dropped role row retired and promotes
the configured bootstrap account to `SUPER_ADMIN`; `CurrentUser`/`AuthUserResponse` carry `studentId`,
`lecturerId`, `classRepOf` and `provisionableRoles`; `StudentEnrollmentService` allows one representative
per class year; `DevSeedRunner` seeds `classrep1` instead of `guardian1`; and the frontend declares the
seven roles, the four offices, the three new permissions and the new payload, with the sidebar registry
open to the super administrator.

`mvn -B test` is 49 tests green, including the matrix proved column by column in
`SecurityWorkflowTests` (an empty body reaches bean validation as `400` for an allowed role and is a
`403` for a refused one, so no fixture is needed) and the representative rule in
`BackendWorkflowTests`.

**18b is done too — one vertical shell for every role** (decision D18). `routes/_authenticated/route.tsx`
now mounts `components/layout/dashboard-layout.tsx` around every screen, `/` included; `GroupLayout`,
`LauncherLayout`, `TopNav`, `GroupSwitcher` and the four `routes/_authenticated/<group>/route.tsx` files
are gone, `_launcher/` became `routes/_authenticated/index.tsx` (`features/dashboard/home.tsx`, one card
per group the role can reach) and the errors page moved to `routes/_authenticated/errors/$error.tsx`.
`sidebar-data.ts` gained `visibleNavSections(role)` (the four groups flattened into the one sidebar, in
launcher order) and **every** entry now carries a `roles` array built from four constants: the four
administrators see everything, the lecturer the coursework it teaches, the class representative the
register plus the student-like set, and the student only its own records. `CommandMenu` lists the same
sections and opens with Home. Write affordances were re-areaed: `PageHeading` takes the `permission` of
its own "Add …" (the coarse `useCanWrite()` is gone), the marks pages ask for `results:write`, the
register for `attendance-records:write` and the sessions for `attendance-sessions:write`, so the lecturer
keeps its three buttons and the school office stops seeing the marks; `UserFormDialog` offers only
`AuthUserResponse.provisionableRoles` (labelled through `ROLE_LABELS`); `ConfigDrawer` lost its
launcher-only `withSidebar` escape. Frontend gates: `npm run lint` 0 errors (25 pre-existing
React-Compiler warnings), `npm run format:check`, `npm run test` 305 tests in 43 files, `npm run build`
and `npm run knip` clean.

**18c (row-level scoping, T1c) is open** — except the writer half of the school office, which takes its
campus from the session (slice 1: the billing run; slice 2: students, staff, classes, accounts and import
rows).

### Phase 19 — Invoice billing run ✅

Decision D19. A clerk no longer creates one invoice per student: `/finance/invoices` gained a third tab
(`features/invoice-billing/`) that posts a **selection** to `POST /api/invoices/bulk` —
`controller/InvoiceController#bulk` + `service/InvoiceBillingService`, contract in `specs/10` §9 — and
renders the per-student report. No Flyway migration and no `SecurityConfig` change: `/api/invoices/**`
already belonged to the school office, and nothing in the schema forbids two invoices for one
`(student, term)`, so "already billed" is a per-request rule (`onExisting: SKIP | FAIL`) rather than a
unique index.

The roster comes from the enrollments of the term's academic year — whole school, a few class years, or
an explicit `studentIds` list that narrows (never widens) that set — because a page holds 100 rows and a
school is bigger. Every student is billed through `InvoiceService.create`, the same write path as a typed
invoice (the argument `ImportService` makes for rows), inside one `REQUIRES_NEW` transaction behind
`StudentRepository.findByIdForUpdate`, so two clerks running the same batch serialise. Fee amounts come
from the national price list (D13) when a line leaves `amount` blank, resolved **once** before the first
row: a missing price is one batch `400`, not five hundred identical row failures. `dryRun` runs the same
statements and rolls each row back. The importer's limits apply: `MAX_STUDENTS = 500`, and per row
`VALID`/`CREATED`/`SKIPPED`/`FAILED`, with `SKIPPED` meaning "an invoice already exists" so a re-run
bills exactly the missing students.

Frontend: `api/invoices.ts` wears the report types (`BulkInvoiceReport` is the second documented
exception to the envelope), `features/invoice-billing/` holds the page (selection in the URL via
`parseBillingSearch`, fee lines and the report on the page, "Check" then "Bill N students" over one
mutation like `/system/imports`), and `features/invoices/tabs.ts` adds the tab beside the list.
`npm run test` gained `features/invoice-billing/search.test.ts`, `mvn -B test` gained
`BulkBillingWorkflowTests`, and `specs/00`, `10`, `11`, `30`, `40` and `README.md`
§2/§8.10 follow in the same change.

**The campus comes from the session (T1c, slice 1).** A run was the one place where the request named a
campus a clerk might not own, so it is where row-level scoping starts: `BulkInvoiceRequest.Selector.schoolId`
became optional, and `InvoiceBillingService.campus(Selector)` reads `CurrentUsers` first — a school office
bills its own school without naming it, naming another campus is a `403` (`"A school office bills its own
school"`), an office with no school of its own (the system administrator) must name one (`400`), and a
request with no selector at all resolves to `null`, as before. `bill(...)` keeps the guard the roster cannot
give: a `studentIds` id of another campus is a `FAILED` row (`"Student belongs to another school"`), so the
narrow list cannot be used to bill a neighbour's children by id. The screen follows without a `search.ts`
change: the campus is `ownSchool?.id ?? search.schoolId` from `GET /api/auth/me`, a school office sees a
read-only campus line instead of the picker (`schoolsQuery` is `enabled: !ownSchool`), and the class years
offered are the ones of the chosen term's academic year (`TermOption.academicYearId` via the new
`LookupParams.detail`, `listClassYearOptionsForSchool(schoolId, academicYearId)`).
`BulkBillingWorkflowTests` gained the four cases (`aSchoolOfficeBillsItsOwnCampusWithoutNamingIt`,
`aSchoolOfficeMayNotBillAnotherCampus`, `aRunWithNoCampusAnywhereIsRejected`,
`aStudentOfAnotherCampusIsNeverBilled`) and logs a real `SCHOOL_ADMIN` in instead of mocking a principal:
64 tests green. `specs/10` §9, `specs/11`, `specs/30` *Billing run*, `specs/40` and `AGENTS.md` rule 10
follow.

## Cross-cutting tracks

### T1 — Authentication and role enforcement

**Backend: done.** Session-cookie auth (decision D8) in `security/`: `POST /api/auth/login`,
`GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/auth/csrf`; reads need any session and each
resource has exactly one writer office (decision D12) — national writes the zones, the roles and the
national catalogue, zonal writes the schools, the school office writes its own data, `/api/users` is
delegated (D14) — and unsafe methods need the `X-XSRF-TOKEN` header; a soft delete, password reset or
role change ends the account's live sessions. `User`, `Role` and `Zone` are load-bearing now (roles are
seeded from `RoleEnum`, the first super administrator from
`APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD`, and the local `dev` profile seeds one
login per role — all seven, the national office included, D15). `SecurityWorkflowTests` and
`BootstrapAdminWorkflowTests` cover the contract;
`specs/10-api-contract.md` §7 is the reference. Since the 2026-12-11 hardening pass the columns
themselves are `enums/WriteArea.java`: `RoleEnum.mayWrite(area)` names the writers, `RoleEnum.permissions()`
is derived from it, and `SecurityConfig` reads it through `writers(WriteArea.X)` instead of restating any
role, so the chain and `GET /api/auth/me` cannot drift. `RolePermissionTests` fails a column nobody writes
and `SecurityWorkflowTests` proves the top row by posting an empty body to every column — 72 tests green.

**SPA: done** — `/sign-in` (CSRF token, then login), the `GET /api/auth/me` probe in
`features/auth/queries.ts`, a guard in `frontend/src/routes/_authenticated/route.tsx` that redirects an
anonymous visitor to `/sign-in?redirect=<url>`, and logout in the account menu. Contract and file map:
`specs/30` §Authentication in the SPA.

**Role-aware UI: done** — the seven roles of `RoleEnum` (`api/auth.ts`), `useCan('<area>:write')` /
`<Can permission='…'>` (`components/crud/can.tsx`) around every row Edit/Delete/Reset button, the
`permission` of its own area on every `PageHeading` "Add …" (no coarse "can write anything" gate), and
`roles` arrays the one shell filters: `visibleNavSections(role)` shows the administrators
`/system/users-and-roles` and `/system/imports`, the lecturer its coursework, the representative the
register and the student its own records. The account menu shows the role, its office and the
zone/school it writes in.
File map and rules: `specs/30` §Role-aware UI.

**Still to do:**

- Row-level scoping (a zonal office only its own zone, a school office only its own school, a lecturer
  only their own class courses) — the design and the open choices are
  [decision D9](#d9--row-level-scoping-t1c). Until then `specs/00` calls the actor model coarse. The
  school office's **writes** already take their campus from the session (`SessionCampus`, D19) on every
  school-level resource, the billing run included; what remains is the read side (which rows a list
  returns) and the zone-level scopes.
- ~~A zone screen in the SPA~~ — done in phase 20: `/academics/zones` renders `/api/zones`.

### T2 — Dashboard aggregates

The group dashboards already count real rows per resource (`api/dashboard.ts#countResource`,
`page=0&size=1` → `totalElements`), and since phase 13 every card drills into its list. Missing: one
aggregate endpoint (enrolments, attendance, outstanding balances) so a dashboard does not fan out into
N count calls, plus a cross-group summary.

### T3 — Invoice envelope decision

Closed in phase 11: `InvoiceResponse` stays the single documented exception to the envelope and
`frontend/src/api/invoices.ts` models it explicitly (decision D3 under [Decided](#decided)).

### T4 — Reporting

Transcripts, statements of account, receipt and invoice PDFs. Results and invoices exist as data only until then, and this needs phases 9 and 12 for inputs.

### T5 — Restore, bulk and cursor paging

Half done in phase 14: **row import** exists (`/api/imports` + `/system/imports`, `specs/10` §8) — an
administrator fills schools, programmes, courses, students and lecturers from a CSV, with a dry run
that rolls back and a per-row report. Phase 19 added the one other batch the product asked for — the
invoice billing run (`specs/10` §9) — which is deliberately not a general batch endpoint: it writes one
resource, per student, through the CRUD service, and reports per student. Still out of scope per `specs/00`: soft-delete restore endpoints,
other bulk operations and cursor pagination; those would touch `BaseCrudController`. Revisit only if
the product asks.

### T7 — Request ergonomics (done, 2026-12-11)

Two loose ends where a form asked a question the server could answer, closed together. `status` is no
longer required on `POST`/`PUT /api/zones` and `/api/schools`: `DomainSupport.statusOrDefault` creates
`ACTIVE` and keeps the stored status on an update that omits it, so a create form never asks and an
edited row round-trips as it came (the schools screen shows the select only while editing). The shared
`DatePicker` browses a window instead of the calendar's default range — `startMonth`/`endMonth`, a
century back for birth dates, `calendarWindow({ yearsForward: 10 })` on the academic-year and term
forms — because `react-day-picker`'s year dropdown only lists those months, which used to hide a
next-year start date. `specs/11` and `specs/30` follow.

## Operational

### O1 — Flyway baseline for the local MariaDB

`Found non-empty schema(s) but no schema history table` blocks `mvn spring-boot:run` on a database whose tables predate Flyway. `specs/21-database-and-migrations.md` §Recovery has both fixes: drop and recreate the schema, or set `spring.flyway.baseline-on-migrate=true` with `spring.flyway.baseline-version=1` for one start and then remove both. `baseline-version=0` is explicitly not a fix. No code change, just a local-environment decision.

## Reusable pieces still unbuilt

Add each one in the phase that first needs it, and document it in the owning spec.

| Piece | Why it is needed | First needed by |
| --- | --- | --- |
| More `getX` detail fetches | `getClassCourse` (attendance roster, phase 8) is the only detail fetch in `src/api/`; every other screen edits from the row it already has, so `knip` has no unused `getX` to report. Phases 11 and 12 needed none either: an invoice row carries its items, and a payment names its invoice through an option loader (`listInvoiceOptions`), not a detail fetch | 13 |

## Known backend filter gaps

None today (verified against the controllers on 2026-12-08): every endpoint has the filters its screen
needs. Add a row here when a screen must filter on something the API cannot express.

## Open decisions

### D9 — Row-level scoping (T1c)

**Open.** Today any session reads every row (`specs/00` calls the actor model coarse). The intended
semantics are already in `README.md` §1: the national office sees everything, a zonal office its zone and
a school office its own school, while lecturers see
attendance and results **for their own courses**, students and guardians read **their own** invoices.
The decision to take before writing code:

- **Scope by what, exactly?** The proposal is: `NATIONAL_ADMIN` unscoped; `ZONAL_ADMIN` scoped to the
  `class_courses` they teach (`lecturer.user` → `user`), which filters `attendance-sessions`,
  `attendance-records`, `coursework-results`, `annual-exam-results` and `class-courses`;
  `STUDENT`/`GUARDIAN` scoped to their own `student` row (`student.user`), which filters
  `student-enrollments`, the four result/attendance resources and `invoices`/`payments`. Everything else
  (schools, programmes, the fee catalogue, `users`, `roles`) stays readable reference data.
- **Where does it live?** One `CurrentUser` → `AccessScope` resolver consumed by
  `BaseCrudController.list(...)` next to the existing `QueryParameters` filter (a JPA `Specification`
  ANDed with the documented filters), so a controller declares its scope once instead of each query
  re-implementing it. `detail`/`create`/`update`/`delete` must answer `404` for a row outside the scope,
  not `403`, so the API does not leak existence.
- **Do the dashboards follow?** `countResource` hits the same list endpoints, so the scoped counts come
  for free - but a lecturer's "students" total then means "students in my classes", which the KPI labels
  must say out loud.

Not started: it changes the read contract for 9 of 21 resources and needs a `SecurityWorkflowTests`
case per role per resource. Documented here so it is a decision, not an accident.

**First slices landed (phase 19 and the D19 follow-up).** The billing run refuses a campus that is not
the caller's: `InvoiceBillingService.campus(Selector)` reads the session instead of the payload, answers
`403` for another school and holds `studentIds` to the same campus. The second slice moved that rule into
one seam, `security/SessionCampus` (`own()`, `resolve()`, `requireOwn()`), and applied it to every other
school-office write — students, staff, school classes, the school-level accounts of `/api/users`, and the
`schoolName` of an import row — so a school office writes its own campus without naming it, a `403` for
another (or for a row that already sits in another), and an office above a school still names one.
Neither is the general `AccessScope` resolver the bullets above propose (reads are still open); both
prove the rule that resolver will apply: the session says who you are, the body only says what you want
from what is yours.

### D10 — Import screen: route guard and manual column mapping

**Open, deliberately deferred.** Phase 14 shipped the narrowest correct behaviour for both, and either
can be widened without touching the backend:

- **Route guard.** `/system/imports` is hidden from the sidebar and the command palette
  (`roles: [the three office roles]` in the nav registry) and `useCan('imports:write')` disables the file input and both buttons,
  so a lecturer who types the URL sees a read-only screen instead of a block. The alternative is a
  role-aware guard in `routes/_authenticated/route.tsx` (`beforeLoad` → `redirect`) or a `<Can permission='imports:write'>`
  page wrapper, which would also have to cover `/system/users-and-roles` — today that screen has no
  route-level guard either, only the nav filter, `PageHeading` and `<Can>`. Stricter, but one more
  place to keep in sync with `sidebar-data.ts`.
  Neither is a security boundary: the `POST` is office-only and answers `403`.
- **Manual header mapping.** `toImportRows()` matches headers to the catalog's column names
  case-insensitively and in any order, and reports a header the resource does not declare under
  "ignored columns". A file whose headers are in another language (or renamed) then imports nothing;
  the alternative is a per-column `Select` that maps an arbitrary header onto a catalog column, which is
  a new UI state (and its own tests) for a case no user has hit yet.

### Decided

| # | Decision | Choice | Landed |
| --- | --- | --- | --- |
| D1 | Two-resource module layout | One route per resource plus a shared `ModuleTabs` strip, so each resource keeps its own `page`/`size`/`sort`. Documented in `specs/30` §Two-resource modules. | phase 3 (`5137d11`) |
| D2 | Backend filter gaps | Close each gap in the phase that needs it: add the param to `QueryParameters` + `BaseCrudController.list(...)`, apply it in the controller's `Filter`, add a matrix row and a workflow test. | phase 3 (`academicYearId`, `5137d11`); 4 and 6 follow the same recipe; 7 added `classAcademicYearId` to `student-enrollments` |
| D3 | Invoice envelope | Keep `InvoiceResponse` as the single documented exception and model it explicitly (`api/invoices.ts` declares the flat `Invoice` type); no items projection is added to the envelope, and `GET /api/invoices/{id}/items` stays unmodelled because every row already carries its items. | phase 11 (`ca6b07f`) |
| D4 | Module URLs | Option A: group-prefixed URLs (`/academics`, `/people`, `/finance`, `/system`), flat module URLs dropped, no redirects. | T6 (`5e6844e`) |
| D5 | Dashboard numbers | Frontend-only `countResource` over the existing list endpoints (`page=0&size=1` → `totalElements`, 60 s stale time); a real aggregate endpoint stays in T2. | T6 (`5e6844e`) |
| D6 | Group map | Four groups — Academics, People, Finance and **System** (users and roles, `/system/settings/*`, help center); `/settings/*` disappears. | T6 (`5e6844e`) |
| D7 | Cross-resource cache invalidation | A mutation takes `alsoInvalidate` key prefixes (`[['invoices']]` on both payment mutations) instead of a hand-written `invalidateQueries` in a component, so the recalculated parent row refreshes with the write. Documented in `specs/30` §Data fetching. | phase 12 (`cd64c9d`) |
| D8 | Auth mechanism | Server-side session + `SCHOOLSESSION` cookie (`HttpOnly`, `SameSite=Lax`) with CSRF double-submit (`XSRF-TOKEN` cookie echoed as `X-XSRF-TOKEN`) instead of JWTs: no token to store in JS, logout is a server-side `invalidate()`, and a soft delete / password reset / role change can end sessions immediately through `SessionRevoker`. Reads need any session; writes follow the writer matrix of D12, and row-level scoping stays in T1c. Documented in `specs/10` §7 and `specs/20` §Security. | T1, backend half |
| D11 | Bulk import shape | The server takes **text rows**, never a file: one generic `POST /api/imports/{resource}` over a catalog of importable resources, rows coerced and validated by the same `*Request` + service a typed create uses, each row in its own transaction, and `dryRun` runs the identical path then rolls each row back. Rejected alternatives: a multipart CSV endpoint (duplicates the parser and the file formats), one endpoint per resource (nothing to reuse), and a batch "all or nothing" transaction (one bad row would hide the good ones). Contract in `specs/10` §8, screen rules in `specs/30` §Bulk import. | phase 14 |
| D12 | Three-office role model | Six roles in three offices: `NATIONAL_ADMIN` (`ZONE`/role/national-catalogue writer), `ZONAL_ADMIN` (writes the schools of its zone), `SCHOOL_ADMIN` (writes its own school's data), plus the read-only `LECTURER`, `STUDENT`, `GUARDIAN`. Every resource has **exactly one** writer office — no cross-level override, reads stay hierarchical — and the matrix lives in `SecurityConfig` (`NATIONAL_CATALOGUE`, the `/api/schools/**` block, `SCHOOL_DATA`), with any unlisted write refused. `roles` gains `office()`, `permissions()` and `canProvision()`, `/api/auth/me` returns `office` + `zone`/`school` + `permissions`, and `zones` becomes a resource (`V2`). Rejected: a single `ADMIN` that outranks everyone (the school office could never be trusted with money), and per-resource permission tables in the database (a second source of truth next to `RoleEnum`). Documented in `specs/10` §7, `specs/11`, `specs/20` §Security, `specs/21`. | this change |
| D13 | National calendar and price list | `academic_years` and `fee_structure` are **national** reference data: the calendar and the price list are the same for every school, so both dropped `school_id` in `V3` (`academic_years` keeps a unique `name`; `fee_structure` a unique `(fee_type_id, currency)`) and both stayed `NATIONAL_ADMIN` writes like the rest of the catalogue. `V3` merges the per-school rows it inherits — academic years by name (oldest wins), fee structures by `(fee_type, currency)` (newest wins), colliding terms/class-years dropped with their children and invoices repointed to the surviving term — then drops the column; the rule is written up in `specs/21`. The `schoolId` filter disappeared from `academic-years`, `terms` and `fee-structures`, and the cross-school guards that only existed because a year had a school (`ClassAcademicYearService`, `SchoolClassService`, `InvoiceService`) went with it. | phase 17 |
| D14 | Delegated provisioning | `/api/users` is the one write every office may call, because a school office has to create the lecturer/student/guardian accounts its own records point at (`StaffRequest.userId` and `StudentRequest.userId` are required). `RoleEnum.canProvision()` caps it: national → any role, zonal → the school-level roles, school → lecturer/student/guardian, and anyone else → `403` (`ForbiddenException`). The *membership* half (this school, this zone) is row-level scoping, T1c. Documented in `specs/10` §7 and `specs/20` §Security. | this change |
| D15 | One dev login per role | The `dev` profile seeds one working account per role — `zonaladmin`, `schooladmin`, `lecturer1`, `student1`, `guardian1` beside `superadmin` — so every column of the writer matrix can be tried in the SPA, hanging off a seeded `Demo Zone` / `Demo Campus`. Configured as `username:password` under `app.seed.*`, blank seeds nothing, idempotent per username, and `dev`-only (a packaged jar never sees it). Documented in `specs/10` §7 and `README.md` §6.3. | this change |
| D16 | Seven roles, two narrow columns | The model grows to seven - `SUPER_ADMIN`, `NATIONAL_ADMIN`, `ZONAL_ADMIN`, `SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT` - and `GUARDIAN` is retired (`V4__super_admin_and_class_rep.sql` soft-deletes the role row and deactivates its accounts; `RolesBootstrap.retireObsoleteRoles()` keeps a stale row gone on every boot). `SUPER_ADMIN` is the break-glass administrator: only it writes `/api/roles/**`, and only it may act in every writer column of `SecurityConfig`. Two columns were narrowed rather than widened: marks (`/api/coursework-results`, `/api/annual-exam-results`) belong to the lecturer - the school office **lost** its override - and `/api/attendance-sessions` to the office or the lecturer. `RoleEnum` gains `Office.SYSTEM`, `isStudentLike()` and `provisionableRoles()`, `/api/auth/me` returns `provisionableRoles`, and `CurrentUser` bumps `serialVersionUID` to `3L` so a session from the previous build re-logs in instead of deserialising a principal with missing components. Documented in `specs/10` §7, `specs/11`, `specs/20`, `specs/21`, `specs/30`. | phase 18a |
| D17 | Class representative | `CLASS_REP` is a student with one extra duty: filling the attendance register of the class year it represents. *Which* year is data, not role - `student_enrollments.class_representative` (new in `V4`, `NOT NULL DEFAULT FALSE`) marks it, at most one active enrolment per class year may carry it (`StudentEnrollmentService` answers `409`), and the login flattens the represented years into `CurrentUser.classRepOf` / `AuthUserResponse.classRepOf`. A representative writes `/api/attendance-records/**` and nothing else; opening a session stays with the office or the lecturer, so no register exists for a class nobody opened. Rejected: a second role for the duty, or a user-to-year table (the enrolment already knows the year). | phase 18a |
| D18 | One dashboard shell for every role | The four group shells collapse into one vertical shell that every role sees, built from the same registry (`sidebar-data.ts`) filtered by `roles` and `permissions`: a national administrator, a lecturer and a student differ by what their sidebar and command palette show, not by the layout around them. `visibleNavSections(role)` flattens the groups for the one `AppSidebar`, `PageHeading` names the write area of its own "Add …", and the shell mounts once in `routes/_authenticated/route.tsx`. Row-level scoping (T1c) stays open. | phase 18b |
| D19 | Invoice billing run | One term's invoices for a **selection**, not a page: `POST /api/invoices/bulk` takes `termId` + `currency` + the fee lines + a `selector` (the campus — taken from the session for a school office, which cannot name another — optionally a few of its class years) and an optional `studentIds` that narrows it, because a page holds 100 rows and a school is bigger — so the server resolves the roster from the enrollments of the term's academic year. Every student goes through `InvoiceService.create` in its own `REQUIRES_NEW` transaction behind a `SELECT … FOR UPDATE` on the student row (the `ImportService`/D11 argument: a batch may not be a second, laxer write path), a line without `amount` is priced from the national price list (D13) once up front so a missing price is one `400`, and `dryRun` runs the same statements then rolls each row back. No Flyway migration and no `SecurityConfig` change (`/api/invoices/**` was already the school office's column), and no unique `(student, term)` index: "already billed" is `onExisting: SKIP \| FAIL`, which makes a re-run idempotent. Rejected: a client-side loop over `POST /api/invoices` (the browser cannot enumerate a school), one endpoint per cohort (nothing to resolve), and silently dropping a student the caller named. Contract in `specs/10` §9, screen in `specs/30` §Billing run. | phase 19 |

| D20 | Campus staff with a `type` | `lecturers` described teachers only, but a campus also employs the school office, the accountant, the librarian and the support staff, and all of them need the same profile and one sign-in account. `V5__staff_and_staff_type.sql` renames the table to `staff` (a rename, not a copy: ids, `user_id`s and `class_courses.lecturer_id` follow, and MariaDB/H2 carry the foreign keys) and adds `type ENUM('ACCOUNTANT','ADMINISTRATOR','LECTURER','LIBRARIAN','SUPPORT') NOT NULL DEFAULT 'LECTURER'` — the default is the backfill, since every existing row *was* a lecturer. `/api/staff` filters on `schoolId` and `staffType` and replaces `/api/lecturers`; `ClassCourseRequest.lecturerId` and the `class_courses.lecturer_id` column keep their names (the field is still the teacher, not any staff member) and `ClassCourseService` refuses a row whose `type` is not `LECTURER` (`400`). `AuthUserResponse.lecturerId` became `staffId` (`CurrentUser.serialVersionUID` 4). Rejected: a second table per trade (four profiles with the same columns), and a nullable `type` (a new row must say what it is). Documented in `specs/10` §2/§5/§8, `specs/11`, `specs/20`, `specs/21`, `specs/30`. | phase 20 |
| D21 | Zone-to-school mapping | Which schools belong to a zone is a write the national office (owner of the zones) and the zonal office (owner of the schools) share, so it became its own column — `WriteArea.ZONE_SCHOOLS` (`zone-schools:write`: national, zonal, and every column for the super administrator) — rather than a widened `schools:write` (that would have handed the national office the whole school row and contradicted D12) or a union rule in the chain (a rule reads exactly one column). One body-less, idempotent command `PUT /api/zones/{zoneId}/schools/{schoolId}` answers the school's `ResourceResponse` and is a `404` for an unknown or soft-deleted zone or school; its rule is declared before `/api/zones/**` so the zonal office is not caught by the catalogue column. `?zoneId=` joined the shared list signature for `/api/schools`, and `/academics/zones` gained a *Schools in this zone* dialog (the members plus a picker gated on `useCan('zone-schools:write')`). Rejected: widening `WriteArea.SCHOOLS`, gating the command on `ZONES` alone, and a `SchoolRequest`-only edit path (the schools form stays the zonal office's). Row-level scoping is still T1c: a zonal office may still move any school, and unassigning a school is not offered. Documented in `specs/10` §2/§3/§7, `specs/11`, `specs/30`, `specs/31`. | phase 21 |

| D22 | A person record provisions its own account | A student or a staff member needed an existing `userId`, so the school office had to create the login on `/system/users-and-roles` first and pick it from a list of every user of every campus — friction, and a way to attach the wrong account. Adding a person now creates the login in the same transaction: `UserService.personUsername` (first initial + surname, lower-cased, letters and digits only, `2`, `3`, … on collision), `UserService.INITIAL_PERSON_PASSWORD` (`password@123`, BCrypt-hashed, never echoed), the role fixed per resource (`STUDENT`, and `LECTURER` for every `StaffType` — the importer's rule, D20) and the profile's campus. The account is provisioned **after** `SessionCampus` resolves the campus, so a refused `400`/`403` body leaves no user behind; an explicit `userId` still links an existing account and an update naming none keeps the one already attached, so no second login is ever created. Rejected: keeping the picker optional with a "create account" checkbox (two code paths for the same school-office flow), and deriving the user on demand at first sign-in (a password nobody was told). The importer keeps its `username`/`password` columns — it is the one path where the caller chooses the credentials. Documented in `specs/10` §7/§8, `specs/11`, `specs/20`, `specs/30`, `specs/31`. | phase 22 |

| D23 | The study year belongs to the enrolment | A `ClassAcademicYear` assumed every student in it was at the same level, but a repeater, a transfer or a fast-tracked student breaks that — and `uk_class_study_year` (one row per class and level) forbade the same class from appearing twice at one level. The level moved to the row that is per student: `student_enrollments.study_year` (`V6`, `INTEGER NOT NULL`, `CHECK (study_year >= 1)`, backfilled from the class year and required on `StudentEnrollmentRequest`), `class_academic_years.study_year` and `uk_class_study_year` dropped. `StudentEnrollmentService` refuses a level above the programme's `durationYears` (`400`), the enrollment list sorts by `studyYear`, and the rows that lost a sortable field sort on their relation instead (`class-academic-years` by `academicYear.startDate`, `class-courses` by `classAcademicYear.schoolClass.name`). Rejected: keeping the level on the class year and adding a per-enrolment override (two sources of truth for one value) and a separate level table (the enrolment already knows the student and the class year). Documented in `specs/00`, `specs/10`, `specs/11`, `specs/21`, `specs/31` and `README.md`. | phase 23 |

| D24 | Drop the class-academic-year | A class is a static catalogue row; the `class_academic_years` link table made every class need a second row before anything could hang off it. `V7__drop_class_years.sql` drops it: `student_enrollments` names `school_class_id` + `academic_year_id` (backfilled from the class-year row; `uk_student_academic_year (student_id, academic_year_id)`; duplicates collapse to the representative, then active, then lowest-id row), `class_courses` names `school_class_id` (`uk_class_course (school_class_id, course_id)`; a duplicate offering across two years is dropped with its children — the V3 rule). The academic-year range check moves to `StudentEnrollmentService` (`400 "Academic year is outside class duration"`); the one representative rule becomes one per (class, academic year). `ClassCourseService` refuses a repeated course in a class (`409`), the "term and course share a year" rule disappears (the offering has no year; the session/term carries it), attendance records and coursework results match the enrolment by the session/term's class and year, annual exam results by class alone, and the billing selector becomes `schoolClassIds` checked active, on the campus and inside the term's academic year (`Class N is not part of the term's academic year`). `classRepOf` keeps the class id with the label `Class - Academic year` (`CurrentUser.RepresentedClass`, `serialVersionUID` 5L). The SPA drops the class-years module, route, dashboard card and option loaders; enrollments and offerings pick a class (and year), the billing run ticks classes. Rejected: keeping `class_academic_years` as a denormalised cache (two sources of truth for a range the class already carries), and keying offerings on (class, year, course) (the same course is taught once to a class; the term says which year). Documented in `specs/00`, `specs/10`, `specs/11`, `specs/20`, `specs/21`, `specs/30`, `specs/31`, `specs/40`, `README.md`, `AGENTS.md`. | phase 24 |
| D25 | Timeless classes and term placements | Classes are reusable groups without academic-year boundaries. Annual enrolments hold programme and study year; `student_class_placements` records the class and representative duty for each enrolment/term, allowing transfers between terms. Course offerings are unique by class, term and course. Attendance and coursework derive term from the offering; annual exam results attach to an annual enrolment and course. Billing and attendance resolve students through term placements. Development migration may discard operational teaching rows rather than infer history. | phase 25 |
| D26 | Programme-neutral classes | A class belongs to a school and has no programme. The annual enrolment retains the student's programme and study year; a term placement may join that enrolment to any class at the same school and may differ in a later term. Every course offered to a class in a term is available to all students placed there, regardless of programme. `V9` drops the class programme column and foreign key; development data need not be preserved. | phase 26 |

## Per-phase exit criteria

A phase is `[x]` only when all of this holds; copy the list into the phase commit series.

- [ ] `mvn -B test` green, with a new backend test whenever a filter or endpoint was touched
- [ ] `cd frontend` then `npm run build`, `lint`, `format:check`, `test` and `knip` all green
- [ ] `features/<module>/search.test.ts` covers the new sort and filter allow-list
- [ ] live smoke against a running backend: create, duplicate `409`, update `200`, delete `204`, one sort outside the allow-list `400`
- [ ] `specs/00` matrix row flipped, and `specs/30`, `specs/31`, `specs/40` plus the playbook updated where behaviour changed
- [ ] `README.md` §2 feature row and §12 roadmap row updated
- [ ] `CHANGELOG.md` line under `[Unreleased]`, ending with the short SHA
- [ ] this file: box ticked and `Last updated` bumped

## Out of scope (do not invent)

From `specs/00-domain-and-scope.md`: multi-tenancy, file uploads, notifications, reporting beyond the result and invoice resources (T4), soft-delete restore endpoints, bulk operations and cursor pagination. T4 and T5 are listed here only so they are not silently reopened.
