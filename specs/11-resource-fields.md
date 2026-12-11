# 11 — Resource fields and request payloads

Last verified: 2026-12-11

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
| `/api/school-classes` | `schoolClass` | `name`, `school` **Ref**, `programme` **Ref**, `startAcademicYear` **Ref**, `endAcademicYear` **Ref** |
| `/api/class-academic-years` | `classAcademicYear` | `studyYear`, `schoolClass` **Ref**, `academicYear` **Ref** |
| `/api/staff` | `staff` | `firstName`, `lastName`, `gender` (`'M'`/`'F'`/null), `email`, `phoneNumber`, `type` (`StaffType`), `user` **Ref** → username, `school` **Ref** |
| `/api/students` | `student` | `firstName`, `surname`, `email`, `studentNumber`, `address`, `phoneNumber`, `user` **Ref** → username, `school` **Ref** |
| `/api/student-enrollments` | `studentEnrollment` | `student` **Ref** → student number, `classAcademicYear` **Ref** → *class name*, `enrollmentDate`, `status` (`EnrollmentStatus`) |
| `/api/class-courses` | `classCourse` | `classAcademicYear` **Ref** → *class name*, `course` **Ref**, `lecturer` **Ref** → `"First Last"` |
| `/api/attendance-sessions` | `attendanceSession` | `classCourse` **Ref** → *course name*, `term` **Ref**, `sessionDate` |
| `/api/attendance-records` | `attendanceRecord` | `attendanceSessionId` **id**, `student` **Ref** → student number, `present` (boolean) |
| `/api/coursework-results` | `courseworkResult` | `student` **Ref**, `classCourseId` **id**, `term` **Ref**, `mark`, `maxMark`, `status` (`ResultStatus`) |
| `/api/annual-exam-results` | `annualExamResult` | `student` **Ref**, `classCourseId` **id**, `mark`, `maxMark`, `status` (`ResultStatus`) |
| `/api/fee-types` | `feeType` | `code`, `name` |
| `/api/fee-structures` | `feeStructure` | `feeType` **Ref**, `amount`, `currency` (`CurrencyEnum`) |
| `/api/invoices/{invoiceId}/items` | `invoiceItem` | `invoiceId` **id**, `feeType` **Ref**, `amount` |

### `/api/invoices` (exception — `InvoiceResponse`, no `fields` wrapper)

`id`, `invoiceNumber`, `school` **Ref**, `student` **Ref** → student number, `term` **Ref**,
`currency`, `totalAmount`, `amountPaid`, `balance`, `status` (`InvoiceStatus`),
`items[]` = `{ id, feeType: Ref, amount }`, `audit`.

## Known shape quirks — treat as-is, do not "fix" in the UI

| Quirk | Consequence |
| --- | --- |
| `attendanceRecord.attendanceSessionId`, `courseworkResult.classCourseId`, `annualExamResult.classCourseId`, `payment.invoiceId`, `invoiceItem.invoiceId` are **bare ids**, while other relations are `Ref` | To show a label you must fetch the related list and look the id up |
| `studentEnrollment.classAcademicYear` and `classCourse.classAcademicYear` label the **class name**, not the study year | Two different class-academic-years for one class share a label |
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
| `/api/users` | `username`*, `password` (min 8 — required on create, optional on update, write-only), `roleId`*, `zoneId`, `schoolId` |
| `/api/academic-years` | `name`*, `startDate`*, `endDate`* |
| `/api/terms` | `name`*, `termNumber`* (≥1), `startDate`*, `endDate`*, `academicYearId`* |
| `/api/programmes` | `code`*, `name`*, `durationYears`* (≥1) |
| `/api/courses` | `code`*, `name`* |
| `/api/school-classes` | `name`*, `schoolId`*, `programmeId`*, `startAcademicYearId`*, `endAcademicYearId`* |
| `/api/class-academic-years` | `studyYear`* (≥1), `schoolClassId`*, `academicYearId`* |
| `/api/staff` | `firstName`*, `lastName`*, `gender` (`'M'`/`'F'`), `email`* (valid), `phoneNumber`, `type`* (`StaffType`), `userId`*, `schoolId`* |
| `/api/students` | `firstName`*, `surname`*, `email`* (valid), `address`, `phoneNumber`, `schoolId`*, `userId`* |
| `/api/student-enrollments` | `studentId`*, `classAcademicYearId`*, `enrollmentDate`, `status` (`ENROLLED` default server-side), `classRepresentative` (boolean, default `false`: this student fills that class year's register, at most one active representative per class year — D17) |
| `/api/class-courses` | `classAcademicYearId`*, `courseId`*, `lecturerId`* (a `staff` row whose `type` is `LECTURER`; anything else is `400` — D20) |
| `/api/attendance-sessions` | `classCourseId`*, `termId`*, `sessionDate`* |
| `/api/attendance-records` | `attendanceSessionId`*, `studentId`*, `status`* (boolean → becomes `fields.present`) |
| `/api/coursework-results` | `studentId`*, `classCourseId`*, `termId`*, `mark`* (≥0), `maxMark`* (>0) |
| `/api/annual-exam-results` | `studentId`*, `classCourseId`*, `mark`* (≥0), `maxMark`* (>0) |
| `/api/fee-types` | `code`*, `name`* |
| `/api/fee-structures` | `feeTypeId`*, `amount`* (>0), `currency`* |
| `/api/invoices` | `studentId`*, `termId`*, `currency`*, `items`* (non-empty list of `{ feeTypeId*, amount* (>0) }`) |
| `/api/invoices/bulk` | `dryRun`, `termId`*, `currency`*, `items`* (non-empty list of `{ feeTypeId*, amount (>0 when given) }`), `selector`* = `{ schoolId` (optional: defaults to the caller's own school; another campus is a `403`), `classAcademicYearIds` (ids; empty means every class of that campus in the term's academic year) }`, `studentIds` (narrows the selector; a student of another campus is one `FAILED` row), `onExisting` (`SKIP` default / `FAIL`) |
| `/api/payments` | `invoiceId`*, `amount`* (>0), `receiptNumber` (blank → auto `RCT-…`), `status`* (`PENDING`/`COMPLETED`/`FAILED`) |

`/api/users` scope (decisions D12 and D16): a `SUPER_ADMIN` or `NATIONAL_ADMIN` account carries neither a
zone nor a school, `zoneId` belongs to a `ZONAL_ADMIN`, and `schoolId` to a school-level role
(`SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT`). An account of a level that carries the wrong field
answers `400` — a login belongs to one level, never two. Omitting a field keeps what the account already
had.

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

Requests use flat `*Id` fields (`schoolId`, `classCourseId`); responses use `Ref` objects with the
same relationship (`school`, `classCourse`). The exceptions are the bare-id response fields listed
under "Known shape quirks" above — those keep the `*Id` form in both directions.

