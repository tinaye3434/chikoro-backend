# 00 — Domain, scope and status

Last verified: 2026-12-22

## Scope

Single-school-group administration for a school management system: campuses, academic
calendar, classes, courses, people (students/staff), enrolments, attendance, results and
finance (fees → invoices → payments). One REST API (Spring Boot) plus one SPA (React) that
consumes it; an administrator can also seed records from a spreadsheet (`10-api-contract.md` §8).

**Actor model today.** Every `/api/**` endpoint outside `/api/auth/**` needs a session cookie, and
unsafe methods also carry the CSRF header. The seven roles of `RoleEnum` (`SUPER_ADMIN`,
`NATIONAL_ADMIN`, `ZONAL_ADMIN`, `SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT`) form four offices,
and every resource has exactly one writer column: the super administrator writes every column, national
writes the zones, the roles and the national catalogue, zonal writes the schools, the school office
writes the people and the money of its school, the lecturer owns the marks and the attendance sessions,
the class representative the attendance records, and `/api/users` is delegated downwards. The
zone-to-school mapping (`PUT /api/zones/{zoneId}/schools/{schoolId}`) is the one column the national
and the zonal office share (D21). Reads are open to every signed-in role. The contract is §7 of
`10-api-contract.md`; the decisions are D12, D16, D17 and D21 in `ROADMAP.md`.

**Chain of offices.** National office → zones → schools → people. The national office sets the
calendar, the programmes, the courses and the national price list, and — with the zonal office — which
schools belong to which zone (D21); a zonal office creates and maintains the schools of its zone; the
school office runs its own people, classes, attendance,
results and money. A lecturer writes the marks and opens the sessions, a class representative fills the
register, and a student login only reads. Row-level scoping —
*which* school or zone a caller may touch — is still open under T1c in `ROADMAP.md` for reads; on the
write side a school office's campus comes from its session everywhere (D19, `SessionCampus`): its
students, staff, classes, accounts, import rows and billing run land on its own school, and naming
another is a `403`.

## How the entities fit together

```
School ─┬─ AcademicYear ─ Term
        ├─ Programme
        ├─ Student ─┬─ StudentEnrollment ─┬─ Programme
        │           │                      ├─ AcademicYear
        │           │                      └─ StudentClassPlacement ─ SchoolClass ─ ClassCourse ─┬─ AttendanceSession ─ AttendanceRecord
        │           │                                                                            ├─ CourseworkResult
        │           │                                                                            └─ AnnualExamResult
        │           ├─ AttendanceRecord
        │           └─ Invoice ─┬─ InvoiceItem ─ FeeType
        │                       └─ Payment
        ├─ Staff ─ ClassCourse
        └─ FeeType ─ FeeStructure
```

Rules of the graph worth remembering:

- A `Term` belongs to an `AcademicYear`. A class is a programme-neutral school grouping (D26).
  `StudentEnrollment` names the student's programme, academic year and own `studyYear`; a student
  holds one enrolment per academic year. `StudentClassPlacement` assigns an enrolment to a class for
  one term, so students from different programmes can share a class and students can change classes
  between terms. There is no class-academic-year row any more.
- A `ClassCourse` = (class, term, course, staff member) — the teaching assignment, one offering per
  class, term and course (D25); it is available to all students placed in that class for the term,
  regardless of programme. The staff row
  must be of type `LECTURER` (D20): the marks of the course belong to whoever teaches it.
- `AttendanceRecord` hangs off an `AttendanceSession` (class-course + date); the student must have a
  placement in the offering's class and term.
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
| Uniqueness | `Role.name`, `User.username`, `AcademicYear.name` (national), `Term.termNumber` per year, `Programme.code`, `Course.code`, `FeeType.code`, `FeeStructure` per `(fee type, currency)` (national), `Payment.receiptNumber` | each `*Service` | `409` |
| Uniqueness | one `ClassCourse` per (class, course); one coursework/annual result per (student, key); one attendance record per (student, session); one student/staff member per `User`; one enrolment per (student, academic year) (`uk_student_academic_year`); duplicate student email | each `*Service` | `409` |
| Calendar | `endDate` on/after `startDate`; term dates inside the academic year; attendance session inside the offering's term; enrolment date inside the academic year; enrolment `studyYear` ≥ 1 and ≤ programme `durationYears`; placement term belongs to the enrolment's academic year | `DomainSupport.ordered`, `TermService`, `AttendanceSessionService`, `StudentEnrollmentService`, `StudentClassPlacementService` | `400` |
| Marks | `0 ≤ mark ≤ maxMark`, `maxMark > 0` | `ResultSupport` | `400` |
| Staff | a `ClassCourse` names a `staff` row whose `type` is `LECTURER`; the other types are profiles, not teaching qualifications (D20) | `ClassCourseService` | `400` |
| Invoices | `totalAmount` = sum of active item amounts; `amountPaid` = sum of `COMPLETED` payments; `balance = total − paid`; status `UNPAID` (paid = 0) / `PARTIALLY_PAID` / `PAID` (paid ≥ total) | `InvoiceTotals.apply` | — |
| Invoices | total may not drop below completed payments; currency may not change once a completed payment exists; `invoiceNumber` auto `INV-XXXXXXXX`; update replaces items (old ones deactivated) | `InvoiceService` | `400` |
| Payments | completed payments may not exceed invoice total; `receiptNumber` auto `RCT-XXXXXXXX` when blank; create/update/delete recalculate the parent invoice under a row lock, invoices locked in ascending id order | `PaymentService` | `400`, `409` |
| Passwords | `UserRequest.password` min 8, BCrypt-hashed (`config/PasswordConfig.java`), never returned | `UserService` | `400` |

Cross-school links raise `400` with "`<label>` belongs to another school"
(`DomainSupport.sameSchool`).

## Module status matrix (2026-12-11)

Every page lives under a group prefix (decision D4 in `ROADMAP.md`), and every one of them renders inside the
same shell (`components/layout/dashboard-layout.tsx`, mounted by `routes/_authenticated/route.tsx`; decision D18):
one sidebar for all seven roles, filtered by the `roles` arrays in
`components/layout/data/sidebar-data.ts`. "`ComingSoonPage`" means the group's `<group>/$module.tsx` catch-all
serves the placeholder **inside that shell**; there is no feature folder for it yet.

| Group | Route | Backend endpoints | Frontend |
| --- | --- | --- | --- |
| — | `/` | — (the home dashboard is static; the group dashboards only count) | `features/dashboard/home.tsx` |
| Academics | `/academics` | counts over `/api/schools`, `/api/programmes`, `/api/courses`, `/api/academic-years`, `/api/school-classes`, `/api/class-courses` | dashboard, `features/dashboard/groups/academics.tsx` |
| Academics | `/academics/zones` | `/api/zones`, `PUT /api/zones/{zoneId}/schools/{schoolId}`, `GET /api/schools?zoneId=` | **implemented** (`features/zones/`) — the simplest national module (no filter, `name`/`status` sort) plus the *Schools in this zone* dialog (D21) |
| Academics | `/academics/schools` | `/api/schools` | **implemented** (`features/schools/`) |
| Academics | `/academics/programmes` | `/api/programmes` | **implemented** (`features/programmes/`) |
| Academics | `/academics/courses` | `/api/courses`, `/api/class-courses` | **implemented** (`features/courses/`, `features/class-courses/`) |
| Academics | `/academics/academic-years` | `/api/academic-years`, `/api/terms` | **implemented** (`features/academic-years/`, `features/terms/`) |
| Academics | `/academics/classes` | `/api/school-classes` | **implemented** (`features/classes/`) |
| People | `/people` | counts over `/api/students`, `/api/staff`, `/api/student-enrollments`, `/api/attendance-sessions`, `/api/attendance-records`, `/api/coursework-results`, `/api/annual-exam-results` | dashboard, `features/dashboard/groups/people.tsx` |
| People | `/people/students` | `/api/students` | **implemented** (`features/students/`) |
| People | `/people/staff` | `/api/staff` | **implemented** (`features/staff/`) — one campus table for lecturers and the rest of the staff, with a `type` facet (D20) |
| People | `/people/enrollments` | `/api/student-enrollments` | **implemented** (`features/enrollments/`) |
| People | `/people/attendance` | `/api/attendance-sessions`, `/api/attendance-records` | **implemented** (`features/attendance-sessions/`, `features/attendance-records/`) |
| People | `/people/results` | `/api/coursework-results`, `/api/annual-exam-results` | **implemented** (`features/coursework-results/`, `features/annual-exam-results/`) |
| Finance | `/finance` | counts over `/api/fee-types`, `/api/fee-structures`, `/api/invoices`, `/api/payments` | dashboard, `features/dashboard/groups/finance.tsx` |
| Finance | `/finance/fees` | `/api/fee-types`, `/api/fee-structures` | **implemented** (`features/fee-types/`, `features/fee-structures/`) |
| Finance | `/finance/invoices` | `/api/invoices` (+ `/{id}/items`, `/bulk`) | **implemented** (`features/invoices/`, `features/invoice-billing/`) — flat `InvoiceResponse`, nested line-item editor, and a third tab for the billing run (D19) |
| Finance | `/finance/payments` | `/api/payments` | **implemented** (`features/payments/`) — bare `invoiceId`, `listInvoiceOptions()` labels, invoice → payments drill-down |
| System | `/system` | counts over `/api/users`, `/api/roles` | dashboard, `features/dashboard/groups/system.tsx` |
| System | `/system/users-and-roles` | `/api/users`, `/api/roles` | **implemented** (`features/users/`, `features/roles/`) — write-only password, reset via `POST /api/users/{id}/password` |
| System | `/system/imports` | `/api/imports` | **implemented** (`features/imports/`) — a CSV is parsed in the browser, checked (dry run), committed, and its report downloaded; not a paged list |
| System | `/system/settings/*` | — | template pages (`features/settings/`) |
| System | `/system/help-center` | — | template page |

## Explicitly out of scope (do not invent)

- Multi-tenancy, file uploads, notifications, reporting beyond the result resources, soft-delete
  restore endpoints, bulk operations **beyond the row import of `10-api-contract.md` §8 and the invoice
  billing run of §9**, cursor pagination. The import is not a file upload: the browser reads the CSV and
  posts text cells, so the server still takes JSON; the billing run is not a general batch endpoint
  either — it creates one resource, per student, through the same service a typed create uses.
  Authentication itself **is** in scope now
  (`security/`), and so is the per-role UI (the nav and the write affordances follow the session's
  role); row-level scoping is not yet, apart from the campus a school office's writes take from its
  session (`SessionCampus`, D19 — §7 and §9).
