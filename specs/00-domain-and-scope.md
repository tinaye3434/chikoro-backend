# 00 — Domain, scope and status

Last verified: 2026-12-08

## Scope

Single-school-group administration for a school management system: campuses, academic
calendar, classes, courses, people (students/lecturers), enrolments, attendance, results and
finance (fees → invoices → payments). One REST API (Spring Boot) plus one SPA (React) that
consumes it.

**Actor model today.** Every `/api/**` endpoint outside `/api/auth/**` needs a session cookie: reads
are open to any signed-in role, writes and `/api/users/**` / `/api/roles/**` are `ADMIN` only, and
unsafe methods also carry the CSRF header. `RoleEnum` (`ADMIN`, `LECTURER`, `STUDENT`, `GUARDIAN`)
is the source of truth for roles; `Role` rows are seeded from it. The contract is §7 of
`10-api-contract.md`.

**Intended actors** (product intent; only the coarse `ADMIN` gate is enforced so far): registrar/admin
(everything), lecturer (attendance + results for their courses), student or guardian (read-only
invoices). Row-level scoping is still open under T1 in `ROADMAP.md`.

## How the entities fit together

```
School ─┬─ AcademicYear ─ Term
        ├─ Programme ─ SchoolClass ─ ClassAcademicYear ─ ClassCourse ─┬─ AttendanceSession ─ AttendanceRecord
        │                                                            ├─ CourseworkResult
        │                                                            └─ AnnualExamResult
        ├─ Student ─┬─ StudentEnrollment ─ ClassAcademicYear
        │           ├─ AttendanceRecord
        │           └─ Invoice ─┬─ InvoiceItem ─ FeeType
        │                       └─ Payment
        ├─ Lecturer ─ ClassCourse
        └─ FeeType ─ FeeStructure
```

Rules of the graph worth remembering:

- A `Term` belongs to an `AcademicYear`; a `ClassAcademicYear` links one `SchoolClass` to one
  `AcademicYear` for a given `studyYear`.
- A `ClassCourse` = (class-academic-year, course, lecturer) — the teaching assignment.
- `AttendanceRecord` hangs off an `AttendanceSession` (class-course + term + date).
- `Invoice` is (student, term, currency, items); `Payment` belongs to an `Invoice`; an invoice's
  `school` is derived from its student.

## Glossary

| Term | Meaning in this codebase |
| --- | --- |
| `fields` | The `Map<String, Object>` inside `ResourceResponse` that carries all resource attributes. Not a flattened DTO. |
| `Reference` | `{ id, label }` — the compact projection of a related entity used inside `fields`. |
| `audit` | `{ createdAt, updatedAt, active }` from `BaseEntity`. |
| Soft delete | `DELETE` sets `active = false`; nothing is physically removed and every read filters `active = true`. |
| School scoping | Child rows store or derive a `school`; cross-school links are rejected by `DomainSupport.sameSchool`. |
| Normalisation | text `trim()`, codes `trim().toUpperCase()`, emails `trim().toLowerCase()` (`DomainSupport.normalize*`). |

## Business rules that are actually enforced

| Area | Rule | Where | Failure |
| --- | --- | --- | --- |
| Uniqueness | `Role.name`, `User.username`, `AcademicYear.name` per school, `Term.termNumber` per year, `Programme.code`, `Course.code`, `FeeType.code`, `Payment.receiptNumber` | each `*Service` | `409` |
| Uniqueness | one `ClassAcademicYear` per (class, year); one `ClassCourse` per (class-year, course); one coursework/annual result per (student, key); one attendance record per (student, session); one student/lecturer per `User`; one enrolment per (student, class-year); duplicate student email | each `*Service` | `409` |
| Calendar | `endDate` on/after `startDate`; term dates inside the academic year; attendance session inside the term; enrolment date inside the academic year; academic year inside the class duration; `studyYear` ≤ programme `durationYears` | `DomainSupport.ordered`, `TermService`, `AttendanceSessionService`, `StudentEnrollmentService`, `ClassAcademicYearService` | `400` |
| Marks | `0 ≤ mark ≤ maxMark`, `maxMark > 0` | `ResultSupport` | `400` |
| Invoices | `totalAmount` = sum of active item amounts; `amountPaid` = sum of `COMPLETED` payments; `balance = total − paid`; status `UNPAID` (paid = 0) / `PARTIALLY_PAID` / `PAID` (paid ≥ total) | `InvoiceTotals.apply` | — |
| Invoices | total may not drop below completed payments; currency may not change once a completed payment exists; `invoiceNumber` auto `INV-XXXXXXXX`; update replaces items (old ones deactivated) | `InvoiceService` | `400` |
| Payments | completed payments may not exceed invoice total; `receiptNumber` auto `RCT-XXXXXXXX` when blank; create/update/delete recalculate the parent invoice under a row lock, invoices locked in ascending id order | `PaymentService` | `400`, `409` |
| Passwords | `UserRequest.password` min 8, BCrypt-hashed (`config/PasswordConfig.java`), never returned | `UserService` | `400` |

Cross-school links raise `400` with "`<label>` belongs to another school"
(`DomainSupport.sameSchool`).

## Module status matrix (2026-12-08)

Every page lives under a group prefix; `/` is the group launcher (decision D4 in `ROADMAP.md`). The
shells are `routes/_authenticated/_launcher/` (`LauncherLayout`, no sidebar) and
`routes/_authenticated/<group>/route.tsx` (`GroupLayout`, sidebar). "`ComingSoonPage`" means the
group's `<group>/$module.tsx` catch-all serves the placeholder **inside that group's shell**; there is
no feature folder for it yet.

| Group | Route | Backend endpoints | Frontend |
| --- | --- | --- | --- |
| — | `/` | — (launcher is static; dashboards only count) | launcher, `features/dashboard/launcher.tsx` |
| Academics | `/academics` | counts over `/api/schools`, `/api/programmes`, `/api/courses`, `/api/academic-years`, `/api/school-classes`, `/api/class-academic-years`, `/api/class-courses` | dashboard, `features/dashboard/groups/academics.tsx` |
| Academics | `/academics/schools` | `/api/schools` | **implemented** (`features/schools/`) |
| Academics | `/academics/programmes` | `/api/programmes` | **implemented** (`features/programmes/`) |
| Academics | `/academics/courses` | `/api/courses`, `/api/class-courses` | **implemented** (`features/courses/`, `features/class-courses/`) |
| Academics | `/academics/academic-years` | `/api/academic-years`, `/api/terms` | **implemented** (`features/academic-years/`, `features/terms/`) |
| Academics | `/academics/classes` | `/api/school-classes`, `/api/class-academic-years` | **implemented** (`features/classes/`, `features/class-academic-years/`) |
| People | `/people` | counts over `/api/students`, `/api/lecturers`, `/api/student-enrollments`, `/api/attendance-sessions`, `/api/attendance-records`, `/api/coursework-results`, `/api/annual-exam-results` | dashboard, `features/dashboard/groups/people.tsx` |
| People | `/people/students` | `/api/students` | **implemented** (`features/students/`) |
| People | `/people/lecturers` | `/api/lecturers` | **implemented** (`features/lecturers/`) |
| People | `/people/enrollments` | `/api/student-enrollments` | **implemented** (`features/enrollments/`) |
| People | `/people/attendance` | `/api/attendance-sessions`, `/api/attendance-records` | **implemented** (`features/attendance-sessions/`, `features/attendance-records/`) |
| People | `/people/results` | `/api/coursework-results`, `/api/annual-exam-results` | **implemented** (`features/coursework-results/`, `features/annual-exam-results/`) |
| Finance | `/finance` | counts over `/api/fee-types`, `/api/fee-structures`, `/api/invoices`, `/api/payments` | dashboard, `features/dashboard/groups/finance.tsx` |
| Finance | `/finance/fees` | `/api/fee-types`, `/api/fee-structures` | **implemented** (`features/fee-types/`, `features/fee-structures/`) |
| Finance | `/finance/invoices` | `/api/invoices` (+ `/{id}/items`) | **implemented** (`features/invoices/`) — flat `InvoiceResponse`, nested line-item editor |
| Finance | `/finance/payments` | `/api/payments` | **implemented** (`features/payments/`) — bare `invoiceId`, `listInvoiceOptions()` labels, invoice → payments drill-down |
| System | `/system` | counts over `/api/users`, `/api/roles` | dashboard, `features/dashboard/groups/system.tsx` |
| System | `/system/users-and-roles` | `/api/users`, `/api/roles` | **implemented** (`features/users/`, `features/roles/`) — write-only password, reset via `POST /api/users/{id}/password` |
| System | `/system/settings/*` | — | template pages (`features/settings/`) |
| System | `/system/help-center` | — | template page |

## Explicitly out of scope (do not invent)

- Multi-tenancy, file uploads, notifications, reporting beyond the result resources, soft-delete
  restore endpoints, bulk operations, cursor pagination. Authentication itself **is** in scope now
  (`security/`), and so is the per-role UI (the nav and the write affordances follow the session's
  role); row-level scoping is not yet.
