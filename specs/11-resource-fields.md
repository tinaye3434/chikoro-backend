# 11 — Resource fields and request payloads

Last verified: 2026-12-08

Source of truth: `src/main/java/com/schoolmanagementsystem/dto/EntityMapper.java` (responses) and
`src/main/java/com/schoolmanagementsystem/dto/*Request.java` (requests). If you add/remove a key
in `EntityMapper`, update this file in the same commit.

Legend for the `fields` column: **`Ref`** = `{ id, label }`, **`id`** = bare number,
everything else is a JSON scalar. `id` + `audit` exist on every resource and are not repeated below.

## Responses

| Endpoint | `resource` | `fields` |
| --- | --- | --- |
| `/api/schools` | `school` | `name`, `email`, `phoneNumber`, `address`, `status` (`StatusEnum`) |
| `/api/roles` | `role` | `name` |
| `/api/users` | `user` | `username`, `role` **Ref** → role name |
| `/api/academic-years` | `academicYear` | `name`, `startDate`, `endDate`, `school` **Ref** |
| `/api/terms` | `term` | `name`, `termNumber`, `startDate`, `endDate`, `academicYear` **Ref** |
| `/api/programmes` | `programme` | `code`, `name`, `durationYears` |
| `/api/courses` | `course` | `code`, `name` |
| `/api/school-classes` | `schoolClass` | `name`, `school` **Ref**, `programme` **Ref**, `startAcademicYear` **Ref**, `endAcademicYear` **Ref** |
| `/api/class-academic-years` | `classAcademicYear` | `studyYear`, `schoolClass` **Ref**, `academicYear` **Ref** |
| `/api/lecturers` | `lecturer` | `firstName`, `lastName`, `gender` (`'M'`/`'F'`/null), `email`, `phoneNumber`, `user` **Ref** → username, `school` **Ref** |
| `/api/students` | `student` | `firstName`, `surname`, `email`, `studentNumber`, `address`, `phoneNumber`, `user` **Ref** → username, `school` **Ref** |
| `/api/student-enrollments` | `studentEnrollment` | `student` **Ref** → student number, `classAcademicYear` **Ref** → *class name*, `enrollmentDate`, `status` (`EnrollmentStatus`) |
| `/api/class-courses` | `classCourse` | `classAcademicYear` **Ref** → *class name*, `course` **Ref**, `lecturer` **Ref** → `"First Last"` |
| `/api/attendance-sessions` | `attendanceSession` | `classCourse` **Ref** → *course name*, `term` **Ref**, `sessionDate` |
| `/api/attendance-records` | `attendanceRecord` | `attendanceSessionId` **id**, `student` **Ref** → student number, `present` (boolean) |
| `/api/coursework-results` | `courseworkResult` | `student` **Ref**, `classCourseId` **id**, `term` **Ref**, `mark`, `maxMark`, `status` (`ResultStatus`) |
| `/api/annual-exam-results` | `annualExamResult` | `student` **Ref**, `classCourseId` **id**, `mark`, `maxMark`, `status` (`ResultStatus`) |
| `/api/fee-types` | `feeType` | `code`, `name` |
| `/api/fee-structures` | `feeStructure` | `school` **Ref**, `feeType` **Ref**, `amount`, `currency` (`CurrencyEnum`) |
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
| `classCourse.lecturer` label is `firstName + " " + lastName`; `lecturer` label style is not used elsewhere | Don't parse it back into parts |
| `payment.currency` comes from the invoice, not the payment row | A payment's currency cannot be edited |
| `attendanceRecord.present` is named `present` but comes from the entity's `status` field | The query filter is `status=true\|false` |
| `invoice.status` and result `status` are server-derived | Never send them in create/update payloads |

## Requests (`POST` and `PUT` use the same record)

`@NotNull`/`@NotBlank`/`@Email`/`@Min`/`@DecimalMin` are enforced by bean validation → `400` with
a `field → message` object. Unannotated fields are optional; strings often accept `null`.

| Endpoint | Payload |
| --- | --- |
| `/api/schools` | `name`*, `email` (valid email), `phoneNumber`, `address`, `status`* (`ACTIVE`/`INACTIVE`) |
| `/api/roles` | `name`* |
| `/api/users` | `username`*, `password` (min 8 — required on create, optional on update, write-only), `roleId`* |
| `/api/academic-years` | `name`*, `startDate`*, `endDate`*, `schoolId`* |
| `/api/terms` | `name`*, `termNumber`* (≥1), `startDate`*, `endDate`*, `academicYearId`* |
| `/api/programmes` | `code`*, `name`*, `durationYears`* (≥1) |
| `/api/courses` | `code`*, `name`* |
| `/api/school-classes` | `name`*, `schoolId`*, `programmeId`*, `startAcademicYearId`*, `endAcademicYearId`* |
| `/api/class-academic-years` | `studyYear`* (≥1), `schoolClassId`*, `academicYearId`* |
| `/api/lecturers` | `firstName`*, `lastName`*, `gender` (`'M'`/`'F'`), `email`* (valid), `phoneNumber`, `userId`*, `schoolId`* |
| `/api/students` | `firstName`*, `surname`*, `email`* (valid), `address`, `phoneNumber`, `schoolId`*, `userId`* |
| `/api/student-enrollments` | `studentId`*, `classAcademicYearId`*, `enrollmentDate`, `status` (`ENROLLED` default server-side) |
| `/api/class-courses` | `classAcademicYearId`*, `courseId`*, `lecturerId`* |
| `/api/attendance-sessions` | `classCourseId`*, `termId`*, `sessionDate`* |
| `/api/attendance-records` | `attendanceSessionId`*, `studentId`*, `status`* (boolean → becomes `fields.present`) |
| `/api/coursework-results` | `studentId`*, `classCourseId`*, `termId`*, `mark`* (≥0), `maxMark`* (>0) |
| `/api/annual-exam-results` | `studentId`*, `classCourseId`*, `mark`* (≥0), `maxMark`* (>0) |
| `/api/fee-types` | `code`*, `name`* |
| `/api/fee-structures` | `schoolId`*, `feeTypeId`*, `amount`* (>0), `currency`* |
| `/api/invoices` | `studentId`*, `termId`*, `currency`*, `items`* (non-empty list of `{ feeTypeId*, amount* (>0) }`) |
| `/api/payments` | `invoiceId`*, `amount`* (>0), `receiptNumber` (blank → auto `RCT-…`), `status`* (`PENDING`/`COMPLETED`/`FAILED`) |

`*` = required. Server-generated / server-owned values that must **never** be sent:
`studentNumber` (auto), `invoiceNumber` (auto `INV-…`), `invoice.totalAmount`/`amountPaid`/
`balance`/`status`, result `status`, `payment.school`, `payment.currency`,
`attendanceRecord.present`, and every `audit` field.

### Request → response naming

Requests use flat `*Id` fields (`schoolId`, `classCourseId`); responses use `Ref` objects with the
same relationship (`school`, `classCourse`). The exceptions are the bare-id response fields listed
under "Known shape quirks" above — those keep the `*Id` form in both directions.

