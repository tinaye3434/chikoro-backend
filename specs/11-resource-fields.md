# 11 — Resource fields and request payloads

Last verified: 2026-12-26

Source of truth: `src/main/java/com/schoolmanagementsystem/dto/EntityMapper.java` (responses) and
`src/main/java/com/schoolmanagementsystem/dto/*Request.java` (requests). If you add/remove a key
in `EntityMapper`, update this file in the same commit.

Legend for the `fields` column: **`Ref`** = `{ id, label }`, **`id`** = bare number,
everything else is a JSON scalar. `id` + `audit` exist on every resource and are not repeated below.

## Responses

| Endpoint | `resource` | `fields` |
| --- | --- | --- |
| `/api/zones` | `zone` | `name`, `email`, `phoneNumber`, `address`, `status` (`StatusEnum`) |
| `/api/schools` | `school` | `name`, `email`, `phoneNumber`, `address`, `status` (`StatusEnum`), `zone` **Ref** → zone name (`null` until scoped) |
| `/api/roles` | `role` | `name` |
| `/api/users` | `user` | `username`, `role` **Ref** → role name, `zone` **Ref** (`null` unless zonal), `school` **Ref** (`null` unless a school-level role) |
| `/api/academic-years` | `academicYear` | `name`, `startDate`, `endDate` |
| `/api/terms` | `term` | `name`, `termNumber`, `startDate`, `endDate`, `academicYear` **Ref** |
| `/api/programmes` | `programme` | `code`, `name`, `durationYears` |
| `/api/courses` | `course` | `code`, `name` |
| `/api/school-classes` | `schoolClass` | `name`, `school` **Ref** |
| `/api/staff` | `staff` | `firstName`, `lastName`, `gender` (`'M'`/`'F'`/null), `email`, `phoneNumber`, `type` (`StaffType`), `user` **Ref** → username, `school` **Ref** |
| `/api/students` | `student` | `firstName`, `surname`, `email`, `studentNumber`, `address`, `phoneNumber`, `user` **Ref** → username, `school` **Ref** |
| `/api/student-enrollments` | `studentEnrollment` | `student`, `programme`, `academicYear` references, `studyYear`, `enrollmentDate`, `status`, `programmeEnrollmentId`, `previousEnrollmentId`, `schoolClassId`, `schoolClassName`, `classRepresentative`, `reconciliationRequired`, `progression` |
| `/api/student-class-placements` | `studentClassPlacement` | `studentEnrollment` **Ref**, `term` **Ref**, `schoolClass` **Ref** → *class name*, `classRepresentative` (boolean — D25) |
| `/api/class-courses` | `classCourse` | `schoolClass` **Ref** → *class name*, `term` **Ref**, `course` **Ref**, `lecturer` **Ref** → `"First Last"` |
| `/api/attendance-sessions` | `attendanceSession` | `classCourse` **Ref** → *course name and term*, `sessionDate` |
| `/api/attendance-records` | `attendanceRecord` | `attendanceSessionId` **id**, `student` **Ref** → student number, `present` (boolean) |
| `/api/coursework-results` | `courseworkResult` | `student` **Ref**, `classCourseId` **id**, `mark`, `maxMark`, `status` (`ResultStatus`); term is derived from offering |
| `/api/annual-exam-results` | `annualExamResult` | `studentEnrollment` **Ref**, `course` **Ref**, `mark`, `maxMark`, `status` (`ResultStatus`) |
| `/api/fee-types` | `feeType` | `code`, `name` |
| `/api/fee-structures` | `feeStructure` | `feeType` **Ref**, `amount`, `currency` (`CurrencyEnum`) |
| `/api/invoices/{invoiceId}/items` | `invoiceItem` | `invoiceId` **id**, `feeType` **Ref**, `quantity`, `unitPrice`, `amount` (line total) |

### `/api/invoices` (exception — `InvoiceResponse`, no `fields` wrapper)

`id`, `invoiceNumber`, `school` **Ref**, `student` **Ref** → student number, `term` **Ref**,
`currency`, `totalAmount`, `amountPaid`, `balance`, `status` (`InvoiceStatus`),
`items[]` = `{ id, feeType: Ref, quantity, unitPrice, amount }`, `audit`. Item `amount` is the line total.

## Known shape quirks — treat as-is, do not "fix" in the UI

| Quirk | Consequence |
| --- | --- |
| `attendanceRecord.attendanceSessionId`, `courseworkResult.classCourseId`, `annualExamResult.classCourseId`, `payment.invoiceId`, `invoiceItem.invoiceId` are **bare ids**, while other relations are `Ref` | To show a label you must fetch the related list and look the id up |
| `studentClassPlacement.schoolClass` and `classCourse.schoolClass` label the **class name** only; the class is timeless (D25) | The annual enrolment carries `programme`, `academicYear` and `studyYear`; the placement carries the class and term |
| `classCourse.lecturer` label is `firstName + " " + lastName`; that label style is not used elsewhere | Don't parse it back into parts. The field is still named `lecturer` (the `class_courses.lecturer_id` column kept its name in D20) while the person is a `staff` row |
| `payment.currency` comes from the invoice, not the payment row | A payment's currency cannot be edited |
| `attendanceRecord.present` is named `present` but comes from the entity's `status` field | The query filter is `status=true\|false` |
| `invoice.status` and result `status` are server-derived | Never send them in create/update payloads |

## Requests (`POST` and `PUT` use the same record)

`@NotNull`/`@NotBlank`/`@Email`/`@Min`/`@DecimalMin` are enforced by bean validation → `400` with
a `field → message` object. Unannotated fields are optional; strings often accept `null`.

| Endpoint | Payload |
| --- | --- |
| `/api/zones` | `name`*, `email` (valid email), `phoneNumber`, `address`, `status` (`ACTIVE`/`INACTIVE`, optional — see below) |
| `/api/schools` | `name`*, `email` (valid email), `phoneNumber`, `address`, `status` (`ACTIVE`/`INACTIVE`, optional — see below), `zoneId` (optional: a zonal administrator's own zone is filled in) |
| `/api/roles` | `name`* — one of the seven `RoleEnum` names |
| `/api/users` | `username`*, `password` (min 8 — required on create, optional on update, write-only), `roleId`*, `zoneId`, `schoolId` (optional for a school office: its own campus) |
| `/api/academic-years` | `name`*, `startDate`*, `endDate`* |
| `/api/terms` | `name`*, `termNumber`* (≥1), `startDate`*, `endDate`*, `academicYearId`* |
| `/api/programmes` | `code`*, `name`*, `durationYears`* (≥1) |
| `/api/courses` | `code`*, `name`* |
| `/api/school-classes` | `name`*, `schoolId` (optional for a school office: its own campus) |
| `/api/staff` | `firstName`*, `lastName`*, `gender` (`'M'`/`'F'`), `email`* (valid), `phoneNumber`, `type`* (`StaffType`), `userId` (optional: left out, the server provisions the account — D22), `schoolId` (optional for a school office: its own campus) |
| `/api/students` | `firstName`*, `surname`*, `email`* (valid), `address`, `phoneNumber`, `schoolId` (optional for a school office: its own campus), `userId` (optional: left out, the server provisions the account — D22) |
| `/api/student-enrollments` | `studentId`*, `programmeId`*, `academicYearId`*, `studyYear`* (1 through programme duration), `schoolClassId`*, `enrollmentDate`; one active continuous enrollment per student |
| `/api/class-courses` | `schoolClassId`*, `termId`*, `courseId`*, `lecturerId`* (LECTURER staff); one offering per (class, term, course) |
| `/api/attendance-sessions` | `classCourseId`*, `sessionDate`* (must fall within offering term) |
| `/api/attendance-records` | `attendanceSessionId`*, `studentId`*, `status`* (boolean → becomes `fields.present`) |
| `/api/coursework-results` | `studentId`*, `classCourseId`*, `mark`* (≥0), `maxMark`* (>0); the student must belong to the offering class during its term |
| `/api/annual-exam-results` | `studentEnrollmentId`*, `courseId`*, `mark`* (≥0), `maxMark`* (>0); course must have an offering in a term of the enrolment year |
| `/api/fee-types` | `code`*, `name`* |
| `/api/fee-structures` | `feeTypeId`*, `amount`* (>0), `currency`* |
| `/api/invoices` | `studentId`*, `termId`*, `currency`*, `items`* (non-empty list of `{ feeTypeId*, amount* (unit price), quantity (positive integer, default 1) }`) |
| `/api/invoices/bulk` | `dryRun`, `termId`*, `currency`*, `items`* (non-empty list of `{ feeTypeId*, amount (unit price override), quantity (positive integer, default 1) }`), `selector`* = `{ schoolId` (optional: defaults to the caller's own school; another campus is a `403`), `schoolClassIds` (ids of classes of that campus that run the term's academic year; empty means every class of that campus in the term's academic year) }`, `studentIds` (narrows the selector; a student of another campus is one `FAILED` row), `onExisting` (`SKIP` default / `FAIL`) |
| `/api/student-enrollments/bulk` | `dryRun`, `schoolId` (optional for a school office), `academicYearId`*, `programmeId`*, `studyYear`*, `enrollmentDate`, `students`* (1–500 rows of `{ studentId*, schoolClassId* }`) |
| `/api/payments` | `invoiceId`*, `amount`* (>0), `receiptNumber` (blank → auto `RCT-…`), `status`* (`PENDING`/`COMPLETED`/`FAILED`) |
| `/api/zones/{zoneId}/schools/{schoolId}` | **no body** — the two ids are the request (`PUT` only, D21); the answer is the school's `school` envelope with `fields.zone` now naming that zone |

`/api/users` scope (decisions D12 and D16): a `SUPER_ADMIN` or `NATIONAL_ADMIN` account carries neither a
zone nor a school, `zoneId` belongs to a `ZONAL_ADMIN`, and `schoolId` to a school-level role
(`SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT`). An account of a level that carries the wrong field
answers `400` — a login belongs to one level, never two. Omitting a field keeps what the account already
had. A school office provisions only its own campus (D19): `schoolId` is optional for it, another campus
is a `403 "A school office provisions its own school"`, and an account that already sits in another
campus is refused rather than moved. An office above a school must name the school of a school-level
account (`400 "A school account needs a school"`); a call with no session at all (a fixture, the dev
seed) keeps the leniency.

`schoolId` on `/api/school-classes`, `/api/staff` and `/api/students` is the same rule (D19,
`security/SessionCampus`): a school office's session supplies its own campus, naming another campus is a
`403` (`"A school office writes its own students"`, `"…its own staff"`, `"…its own classes"`), and a row
that already belongs to another campus answers the same `403` instead of being re-homed by an edit. An
office above a school that leaves `schoolId` out is a `400` (`"A student needs a school"`, `"A staff member
needs a school"`, `"A class needs a school"`).

`userId` on `/api/staff` and `/api/students` is optional since D22: left out, the server creates the
sign-in account in the same transaction and returns it as `fields.user` (`Ref` → username). The username
is the first letter of the first name plus the surname, lower-cased and stripped to letters and digits
(`John Smith` → `jsmith`), with `2`, `3`, … appended when the name is taken; the password is
`password@123` (BCrypt-hashed, write-only, never echoed), the role is `STUDENT` for a student and
`LECTURER` for every `StaffType` (D20), and the account sits in the profile's campus. Naming a `userId`
still links that existing account, and an update that leaves it out keeps the account the person already
has rather than provisioning a second one. The account is created **after** the campus is resolved, so a
`400`/`403` refused profile leaves no account behind.

`*` = required. Server-generated / server-owned values that must **never** be sent:
`studentNumber` (auto), `invoiceNumber` (auto `INV-…`), `invoice.totalAmount`/`amountPaid`/
`balance`/`status`, result `status`, `payment.school`, `payment.currency`,
`attendanceRecord.present`, and every `audit` field.

`status` on `/api/zones` and `/api/schools` is the one status that is not a hard requirement: a create
without it stores `ACTIVE` and an update without it keeps the status the row already had
(`DomainSupport.statusOrDefault`), so a create form never has to ask and an edited row can be sent back
as it came.

`type` on `/api/staff` is required and never defaulted by the API: the database default (`LECTURER`)
exists only for the rows `V5` found in `lecturers`, so a create that leaves the type out is a `400`
while the migration leaves old data valid.

The billing run of `10-api-contract.md` §9 is the one request whose answer is a report, not a record:
`BulkInvoiceReport` = `{ dryRun, termId, currency, total, valid, created, skipped, failed,
rows[] = { studentId, studentLabel, status, invoiceId, invoiceNumber, message } }`. An `items[]` entry
without `amount` is priced from the national price list, which is the only place the API fills an
amount in for the caller.

### Request → response naming

The combined enrollment run of `10-api-contract.md` section 10 answers
`BulkEnrollmentReport` = `{ dryRun, total, valid, created, skipped, failed,
rows[] = { studentId, studentLabel, status, enrollmentId, message } }`.

Requests use flat `*Id` fields (`schoolId`, `classCourseId`); responses use `Ref` objects with the
same relationship (`school`, `classCourse`). The exceptions are the bare-id response fields listed
under "Known shape quirks" above — those keep the `*Id` form in both directions.

