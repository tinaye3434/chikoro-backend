# Implementation roadmap

Sequence and progress for the remaining build. This file owns **order and status** only:

- what is true now → [`specs/00-domain-and-scope.md`](specs/00-domain-and-scope.md) (module status matrix, enforced rules)
- what landed when → [`CHANGELOG.md`](CHANGELOG.md)
- how to build a phase → [`specs/playbooks/add-frontend-module.md`](specs/playbooks/add-frontend-module.md) and [`specs/playbooks/add-backend-resource.md`](specs/playbooks/add-backend-resource.md)

Last updated: 2026-12-07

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
| 3 | `/academic-years`: academic years and terms | `[ ]` |
| 4 | `/classes`: classes and class-academic-years | `[ ]` |
| 5 | `/lecturers` | `[ ]` |
| 6 | `/courses` second half: class-course offerings | `[ ]` |
| 7 | `/enrollments` | `[ ]` |
| 8 | `/attendance`: sessions and records | `[ ]` |
| 9 | `/results`: coursework and annual exam | `[ ]` |
| 10 | `/fees`: fee types and fee structures | `[ ]` |
| 11 | `/invoices`: invoices and line items | `[?]` |
| 12 | `/payments` | `[ ]` |
| 13 | `/users-and-roles` | `[ ]` |
| T1 | Authentication and role enforcement | `[ ]` |
| T2 | Dashboard aggregates | `[ ]` |
| T3 | Invoice envelope decision | `[?]` |
| T4 | Reporting: transcripts, statements, PDFs | `[ ]` |
| T5 | Restore, bulk and cursor paging | `[ ]` |
| O1 | Flyway baseline for the local MariaDB | `[ ]` |

## Completed phases

### Phase 0 — shared frontend list foundation

`lib/list-search.ts`, `hooks/use-server-sort.ts`, zero-based `useTableUrlState`, the `pageSizes` and `showSearch` props on the data-table components, `components/crud/*` and `api/lookups.ts`. Commit `71f61db`.

### Phase 1 — `/schools`

Plain-module reference: URL-owned paging and `name`/`status` sort, status badges, CRUD through the CRUD shell, a zod form with an optional email, and no faceted filter because the resource declares none. Commit `0c1b220`.

### Phase 2 — `/programmes` and `/courses` (catalogue half)

`/programmes` is full CRUD with a numeric `durationYears`; `/courses` covers `/api/courses` (`code`/`name`) only. A duplicate `code` returns `409` with a string message and no `fieldErrors`, so the dialogs render it as a form root error. `/api/class-courses` is deferred to phase 6. Commits `84542a2`, `c87280c`.

## Remaining screens

Each phase replaces one `ComingSoonPage` served by `frontend/src/routes/_authenticated/$module.tsx` with a real route folder, following the add-frontend-module playbook end to end.

### Phase 3 — `/academic-years`

- **Endpoints** — `/api/academic-years` (filter `schoolId`; sort `name`, `startDate`, `endDate`) and `/api/terms` (filter `schoolId`, `termId`; sort `name`, `termNumber`, `startDate`, `endDate`).
- **Depends on** — phase 1 for school options.
- **Backend** — add an `academicYearId` filter to `TermController.Filter`; today a term can only be addressed by its own row id, so the terms of a given year cannot be listed.
- **Frontend** — the first two-resource module: settle the layout convention (decision D1) and document it in `specs/30`, then `api/academic-years.ts`, `api/terms.ts`, query keys and the feature folders.
- **Unblocks** — 4, 8, 9 and 11, because each of them needs a year or term picker.

### Phase 4 — `/classes`

- **Endpoints** — `/api/school-classes` (filter `schoolId`; sort `name`) and `/api/class-academic-years` (filter `schoolId`; sort `studyYear`).
- **Depends on** — phase 3 for academic-year options and phase 2 for programme options.
- **Backend** — `ClassAcademicYearController.Filter` needs `schoolClassId` and `academicYearId`; today it accepts `schoolId` only, so the offerings of one class cannot be listed.
- **Frontend** — the second two-resource module. The `studyYear <= durationYears` rule is enforced server-side, so the form mirrors `@Min(1)` only.
- **Unblocks** — 6, 7 and 8.

### Phase 5 — `/lecturers`

- **Endpoints** — `/api/lecturers` (filter `schoolId`; sort `firstName`, `lastName`, `email`).
- **Depends on** — phase 1 for school options; `listUserOptions` already exists.
- **Backend** — none.
- **Frontend** — a plain clone of `/schools` plus an optional user picker; one user maps to at most one lecturer and the server enforces it.
- **Unblocks** — 6 for the lecturer picker and 13 for the reverse link.

### Phase 6 — `/courses` second half (class-course offerings)

- **Endpoints** — `/api/class-courses` (filter `schoolId` and `classCourseId`, which is the row id).
- **Depends on** — phase 4 for class-academic-year options, phase 5 for lecturer options and phase 2 for the course catalogue.
- **Backend** — filter by `classAcademicYearId` (optionally `courseId` and `lecturerId`) and add a `sortableFields()` override, because today it inherits `id`/`createdAt`/`updatedAt` and no column can sort.
- **Frontend** — takes `/courses` out of partial status: a tab on `/courses`, or a section on a class detail once one exists.
- **Unblocks** — 8 and 9.

### Phase 7 — `/enrollments`

- **Endpoints** — `/api/student-enrollments` (filter `schoolId`, `studentId`, `status`; sort `enrollmentDate`, `status`).
- **Depends on** — phase 4 for class-academic-year options, plus a student option loader, which does not exist yet.
- **Backend** — none; the filters are sufficient.
- **Frontend** — extends `api/lookups.ts` so an option label can be composite; `status` renders as badges.
- **Unblocks** — 11, because an invoice needs an enrolled student.

### Phase 8 — `/attendance`

- **Endpoints** — `/api/attendance-sessions` (filter `schoolId`, `termId`, `classCourseId`; sort `sessionDate`) and `/api/attendance-records` (filter `schoolId`, `studentId`, `sessionId`, `present`; sort `status`).
- **Depends on** — phases 3 and 6.
- **Backend** — none; the session-inside-term rule already exists.
- **Frontend** — the first master-to-detail roster: pick a session, then mark each enrolled student and save per record (bulk is out of scope). It needs a date input.
- **Unblocks** — nothing; it is the deepest leaf of the teaching tree.

### Phase 9 — `/results`

- **Endpoints** — `/api/coursework-results` (filter `schoolId`, `studentId`, `termId`, `classCourseId`, `status`; sort `mark`, `maxMark`, `status`) and `/api/annual-exam-results` (same sort; filter without `termId`).
- **Depends on** — phases 3 and 6.
- **Backend** — none; `ResultSupport` enforces `0 <= mark <= maxMark` and `maxMark > 0`, so the zod schema mirrors those two rules and nothing more.
- **Frontend** — a two-resource module with `ResultStatus` badges.

### Phase 10 — `/fees`

- **Endpoints** — `/api/fee-types` (no filter, a global catalogue; sort `code`, `name`) and `/api/fee-structures` (filter `schoolId`; sort `amount`, `currency`).
- **Depends on** — phase 1.
- **Backend** — none; a fee structure is fee type plus school plus amount plus currency, with no term.
- **Frontend** — a two-resource module, plus `CurrencyEnum` values and money formatting.

### Phase 11 — `/invoices`

- **Endpoints** — `/api/invoices` (filter `schoolId`, `studentId`, `termId`, `status`; sort `invoiceNumber`, `totalAmount`, `amountPaid`, `balance`, `status`) and `GET /api/invoices/{id}/items`.
- **Depends on** — phases 7, 3 and 10. Blocked by decision D3.
- **Backend** — none; totals, status and `INV-XXXXXXXX` numbers are derived in `InvoiceService`.
- **Frontend** — the only module without `fields`: `InvoiceResponse` is flat, so `api/invoices.ts` needs its own type and the columns read top-level keys. Line items are the first nested, editable collection.
- **Unblocks** — 12.

### Phase 12 — `/payments`

- **Endpoints** — `/api/payments` (filter `schoolId`, `invoiceId`, `status`; sort `receiptNumber`, `amount`, `status`).
- **Depends on** — phase 11.
- **Backend** — none; the parent invoice is recalculated under a row lock and `RCT-XXXXXXXX` is generated when blank.
- **Frontend** — an invoice picker, `PaymentStatus` badges, and the exceeds-the-invoice-total `400` surfaced as a form root error.

### Phase 13 — `/users-and-roles`

- **Endpoints** — `/api/users` (no filter; sort `username`) and `/api/roles` (no filter; sort `name`).
- **Depends on** — phase 5, so the lecturer link is meaningful; otherwise independent.
- **Backend** — none; BCrypt hashing and the eight-character minimum are server-side.
- **Frontend** — the first write-only field. A password is never returned, so the edit form treats it as optional and never pre-fills it; `components/password-input.tsx` already exists.

## Cross-cutting tracks

### T1 — Authentication and role enforcement

There is no login: `/api/**` is open and `frontend/src/routes/_authenticated/route.tsx` is a bare layout with no guard, no sign-in route and no auth store. This needs Spring Security plus token issuing on the backend, a sign-in screen and a guard on the frontend, and it makes `User` and `Role` load-bearing. Nothing currently depends on it, so it can land last.

### T2 — Dashboard aggregates

`/` renders the template dashboard with static demo data and there is no dashboard API. It needs a new endpoint for enrolments, attendance and outstanding balances, and it is only meaningful after phases 7, 8 and 11.

### T3 — Invoice envelope decision

`/api/invoices` is the single documented exception to the `ResourceResponse` envelope. Either accept it and model `InvoiceResponse` explicitly in phase 11, or add an items projection to the envelope. Decide before phase 11, because changing it afterwards reworks the api module and every invoice column.

### T4 — Reporting

Transcripts, statements of account, receipt and invoice PDFs. Results and invoices exist as data only until then, and this needs phases 9 and 12 for inputs.

### T5 — Restore, bulk and cursor paging

Out of scope per `specs/00`; implementing it would touch `BaseCrudController`. Revisit only if the product asks.

## Operational

### O1 — Flyway baseline for the local MariaDB

`Found non-empty schema(s) but no schema history table` blocks `mvn spring-boot:run` on a database whose tables predate Flyway. `specs/21-database-and-migrations.md` §Recovery has both fixes: drop and recreate the schema, or set `spring.flyway.baseline-on-migrate=true` with `spring.flyway.baseline-version=1` for one start and then remove both. `baseline-version=0` is explicitly not a fix. No code change, just a local-environment decision.

## Reusable pieces still unbuilt

Add each one in the phase that first needs it, and document it in the owning spec.

| Piece | Why it is needed | First needed by |
| --- | --- | --- |
| Composite option labels in `api/lookups.ts` (a single `labelField` today) | Students are `firstName` plus `surname`; class-academic-years need `name` plus `StudyYear n` | 7, then 8, 9, 11, 12 |
| Two-resource module layout convention | Four sidebar entries map to two endpoints each | 3, documented in `specs/30` |
| Nested collection editing | Invoice line items are the first non-flat save payload | 11 |
| Date inputs (`components/date-picker.tsx` exists but is unused) | Calendar, attendance, results and payments are all date-driven | 3, 8, 9, 12 |
| A real `getX` detail fetch | Unused everywhere today; knip reports `getStudent` as an unused export | 8 or 11 |

## Known backend filter gaps

Verified against the controllers on 2026-12-07. Every endpoint not listed here has filters adequate for its screen.

| Endpoint | Filter today | Gap |
| --- | --- | --- |
| `/api/terms` | `schoolId`, `termId` | no `academicYearId`, so the terms of a year cannot be listed |
| `/api/class-academic-years` | `schoolId` | no `schoolClassId`, no `academicYearId` |
| `/api/class-courses` | `schoolId`, `classCourseId` (row id) | no `classAcademicYearId`, `courseId` or `lecturerId`; also no `sortableFields()` override |

## Open decisions

| # | Decision | Options | Blocks |
| --- | --- | --- | --- |
| D1 | Two-resource module layout | tabs inside one route, or child routes such as `/academic-years/years` and `/academic-years/terms` | phase 3 |
| D2 | Backend filter gaps | close each one in the phase that needs it (smallest diff), or backfill all three first | 3, 4, 6 |
| D3 | Invoice envelope | keep `InvoiceResponse` and model it explicitly, or add an items projection to the envelope | 11 |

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
