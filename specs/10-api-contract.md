# 10 — API contract

Last verified: 2026-12-26

Applies to every endpoint under `/api`. Backend source of truth:
`src/main/java/com/schoolmanagementsystem/controller/BaseCrudController.java` and
`src/main/java/com/schoolmanagementsystem/dto/*`. Exhaustive per-field schemas are generated at
runtime by springdoc: `/v3/api-docs` and `/swagger-ui.html`. This file pins the rules OpenAPI
does **not** express.

## 1. Envelope

Single resource (`Student`, `School`, …):

```json
{
  "id": 12,
  "resource": "student",
  "fields": {
    "firstName": "Tariro",
    "surname": "Moyo",
    "school": { "id": 1, "label": "Main Campus" }
  },
  "audit": { "createdAt": "2026-02-01T08:12:33.442", "updatedAt": "2026-02-03T10:00:00.001", "active": true }
}
```

- `id` — database id; `fields` never repeats it.
- `resource` — singular camelCase type name (`school`, `user`, `academicYear`, `classCourse`,
  `attendanceRecord`, …). Full list in `11-resource-fields.md`.
- `fields` — ordered map containing **only** the keys documented in `11-resource-fields.md`.
- `audit` — `createdAt`, `updatedAt` (server local time, ISO-8601, no offset), `active`.
- Related entities are projected as `Reference` = `{ "id": number, "label": string }`. A raw
  numeric id (e.g. `invoiceId`, `classCourseId`) means no projection exists — never assume a
  shape, check `11-resource-fields.md`.

Collection response is a Spring `Page<O>`:

```json
{ "content": [ ... ], "totalElements": 137, "totalPages": 7, "size": 20, "number": 0,
  "first": true, "last": false, "empty": false }
```

The frontend types only those eight keys (`SpringPage<T>` in `frontend/src/api/types.ts`).

### The exceptions

`/api/invoices` returns `InvoiceResponse`, **not** `ResourceResponse`:
`{ id, invoiceNumber, school: Reference, student: Reference, term: Reference, currency,
totalAmount, amountPaid, balance, status, items: [{ id, feeType: Reference, quantity, unitPrice, amount }], audit }`.

An invoice item request supplies `amount` as the unit price and may supply `quantity` as a whole
number from 1 to 2,147,483,647. Omitted or null quantity defaults to 1. The server rounds the unit
price to cents (half-up), rejects a rounded price below 0.01, and multiplies by quantity. Response
items expose the unit price separately, with `amount` equal to the line total. The invoice total is
the sum of those lines. An edit still cannot reduce the invoice total below completed payments.

This is a deliberate exception, not a gap (decision D3 in `ROADMAP.md`): an invoice is an aggregate
whose items and derived totals belong to the row, so `/finance/invoices` models the flat shape
explicitly in `frontend/src/api/invoices.ts` instead of the frontend carrying two readers. Every new
resource still returns the envelope.

`/api/auth/**` returns `AuthUserResponse` = `{ id, username, role }` instead of the envelope — a
session is not a resource. Details in §7.

`/api/imports/**` answers `ImportCatalog` and `ImportReport` instead of the envelope — a column guide
and a per-row verdict describe an operation, not a row of data. Details in §8.

`POST /api/invoices/bulk` answers `BulkInvoiceReport` instead of the envelope — a billing run names a
roster and reports what became of every student in it. Details in §9.

`POST /api/student-enrollments/bulk` returns a `BulkEnrollmentReport` for the students and starting classes
in one enrollment run. Section 10 describes the workflow and the history and roster responses.

## 2. Verbs and status codes

| Action | Request | Success |
| --- | --- | --- |
| List | `GET /api/<resource>?page&size&sort&<filters>` | `200` |
| Read | `GET /api/<resource>/{id}` | `200`, or `404` |
| Create | `POST /api/<resource>` body = `*Request` | `201` + created resource |
| Update | `PUT /api/<resource>/{id}` body = `*Request` (full replacement) | `200` + updated resource |
| Delete | `DELETE /api/<resource>/{id}` | `204`, empty body — **soft delete** |
| Invoice items | `GET /api/invoices/{invoiceId}/items` | `200` + `ResourceResponse[]` (`invoiceItem`) |
| Map a school to a zone | `PUT /api/zones/{zoneId}/schools/{schoolId}` — no body | `200` + the school's `ResourceResponse`; idempotent, `404` for an unknown or soft-deleted zone or school |

`PUT` is a full replacement, not a patch. Unknown JSON properties are ignored by Jackson
defaults. There are no `PATCH` endpoints.

`PUT /api/zones/{zoneId}/schools/{schoolId}` is the one command outside a CRUD update (decision D21):
it has no body — the two ids are the whole request — assigning the zone a school already holds is a
no-op answered `200`, and another zone moves it. It is a writer column of its own
(`zone-schools:write`, §7), because the national office and the zonal office share it although only
the zonal office writes `/api/schools/**`.

## 3. List parameters

| Param | Type | Default | Behaviour |
| --- | --- | --- | --- |
| `page` | int | `0` | Negative values are clamped to `0`. |
| `size` | int | `20` | Clamped to `1..100`. Asking for more than 100 silently returns 100; the UI offers 10/20/50/100. |
| `sort` | `field[,asc\|desc]` | `id,asc` | `field` must be in the resource's allow-list, else `400 Unsupported sort field: <field>`. Direction must be `asc`/`desc`, else `400 Sort direction must be asc or desc`. |
| `schoolId` | long | — | Applied only where the matrix below declares it. |
| `studentId` | long | — | idem |
| `termId` | long | — | idem |
| `classCourseId` | long | — | idem |
| `attendanceSessionId` | long | — | idem |
| `invoiceId` | long | — | idem |
| `academicYearId` | long | — | idem |
| `schoolClassId` | long | — | idem |
| `courseId` | long | — | idem |
| `lecturerId` | long | — | idem (the class-course teacher; the column keeps its name after the `staff` rename, D20) |
| `staffType` | string | — | `StaffType` name, case-insensitive (`lecturer`); unknown value → `400`. |
| `status` | string | — | Enum name, case-insensitive (`paid`), or `true`/`false` for `attendance-records`. Unknown value → `400`. |
| `zoneId` | long | — | Applied only where the matrix below declares it (`schools`: the schools assigned to one zone, D21). |

Filters a resource does not declare are accepted and **ignored** (they are part of the shared
base signature). Never rely on a filter the matrix does not list.

### Filter/sort matrix

| Resource | Declared filters | Sortable fields (plus `id`, `createdAt`, `updatedAt`) |
| --- | --- | --- |
| `zones` | — | `name`, `status` |
| `schools` | `zoneId` | `name`, `status` |
| `roles` | — | `name` |
| `users` | — | `username` |
| `academic-years` | — | `name`, `startDate`, `endDate` |
| `terms` | `academicYearId`, `termId` (row id) | `name`, `termNumber`, `startDate`, `endDate` |
| `programmes` | — | `code`, `name`, `durationYears` |
| `courses` | — | `code`, `name` |
| `school-classes` | `schoolId` | `name` |
| `staff` | `schoolId`, `staffType` | `firstName`, `lastName`, `email`, `type` |
| `students` | `schoolId`, `studentId` (row id) | `firstName`, `surname`, `email`, `studentNumber` |
| `student-enrollments` | `schoolId` (via student), `studentId`, `programmeId`, `academicYearId`, `status` | `studyYear`, `enrollmentDate`, `status` |
| `student-class-placements` | `schoolId` (via enrolment), `studentId`, `studentEnrollmentId`, `academicYearId`, `termId`, `schoolClassId`, `classRepresentative` | `term.startDate`, `schoolClass.name` |
| `class-courses` | `schoolId` (via class), `classCourseId` (row id), `schoolClassId`, `termId`, `courseId`, `lecturerId` | `term.startDate`, `course.name`, `lecturer.lastName`, `schoolClass.name` |
| `attendance-sessions` | `schoolId`, `termId`, `classCourseId` | `sessionDate` |
| `attendance-records` | `schoolId`, `studentId`, `attendanceSessionId`, `status` (`true`/`false`) | `status` |
| `coursework-results` | `schoolId`, `studentId`, `termId`, `classCourseId`, `status` (`ResultStatus`) | `mark`, `maxMark`, `status` |
| `annual-exam-results` | `schoolId`, `studentId`, `classCourseId`, `status` (`ResultStatus`) | `mark`, `maxMark`, `status` |
| `fee-types` | — | `code`, `name` |
| `fee-structures` | — | `amount`, `currency` |
| `invoices` | `schoolId`, `studentId`, `termId`, `status` (`InvoiceStatus`) | `invoiceNumber`, `totalAmount`, `amountPaid`, `balance`, `status` |
| `payments` | `schoolId`, `invoiceId`, `status` (`PaymentStatus`) | `receiptNumber`, `amount`, `status` |

The frontend mirrors the sort allow-lists in the `sort` regex of each route's
`validateSearch` (see `31-frontend-backend-sync.md`). A sort key may be **dotted** (`course.name`): it
is a JPA property path on the resource's own entity, so ordering happens on the related row. The path
may cross more than one relation — `classCourse.schoolClass.school.name` would sort sessions by campus,
for example.

## 4. Errors

Every failure uses this body (`ApiExceptionHandler.ApiError`):

```json
{ "timestamp": "2026-02-03T10:00:00.123", "status": 400, "error": "Bad Request",
  "message": "Invoice total cannot be less than completed payments",
  "path": "/api/invoices/7" }
```

`message` is **either** a string **or** an object of `field → message` (bean-validation failures).

| Status | When | `message` |
| --- | --- | --- |
| `400` | `BusinessValidationException`, type mismatch, bad enum, unparseable id, unsupported sort | string |
| `400` | Bean validation on the request body | object, e.g. `{ "email": "must be a well-formed email address" }` |
| `400` | Unreadable request body (`HttpMessageNotReadableException`, e.g. malformed JSON) | `"Malformed or unreadable request body"` |
| `404` | `NotFoundException` — id missing **or** soft-deleted | string, `"Student not found: 5"` |
| `404` | Unknown path (`NoResourceFoundException`) | Spring's detail, e.g. `"No static resource api/no-such-resource."` |
| `405` | Method not supported on that path (`HttpRequestMethodNotSupportedException`) | Spring's detail |
| `409` | `ConflictException` (duplicates in `00-domain-and-scope.md`) | string |
| `409` | `DataIntegrityViolationException` (DB constraint won a race) | `"The operation conflicts with existing data"` |
| `500` | Anything else — the catch-all `@ExceptionHandler(Exception.class)` | `"Unexpected server error"`, stack trace logged server-side |
| `401` | No session, or a session revoked by a soft delete / password reset / role change | `"Authentication required"` |
| `403` | Signed in, but this office may not write this resource | `"You do not have permission to perform this action"` |
| `403` | Unsafe method without a valid `X-XSRF-TOKEN` header (see §7) | `"You do not have permission to perform this action"` |

`401`/`403` are written by `security/ApiErrorWriter` — filter-chain failures never reach
`@RestControllerAdvice` — into exactly the body above. **Every** failure uses that body: the explicit
`@ExceptionHandler` methods map the domain exceptions, and the catch-all keeps the envelope for the
rest — exceptions that are Spring `ErrorResponse`s (unknown path, unsupported method, unacceptable
media type, …) keep their own status and `detail`, while anything unexpected becomes the logged
`500` and never leaks its cause to the client. `message` is therefore always present; the
frontend's `normalizeApiError` still tolerates its absence.

## 5. Enums (wire values are the exact Java names)

| Enum | Values | Used by |
| --- | --- | --- |
| `StatusEnum` | `ACTIVE`, `INACTIVE` | `School.status`, `Zone.status` |
| `StaffType` | `LECTURER`, `ADMINISTRATOR`, `ACCOUNTANT`, `LIBRARIAN`, `SUPPORT` | `Staff.type` (D20) — only `LECTURER` may be assigned to a class course |
| `EnrollmentStatus` | `ENROLLED`, `COMPLETED`, `WITHDRAWN`, `DEFERRED` | Programme enrollment lifecycle |
| `InvoiceStatus` | `UNPAID`, `PARTIALLY_PAID`, `PAID` | `Invoice.status` (server-derived) |
| `PaymentStatus` | `PENDING`, `COMPLETED`, `FAILED` | `Payment.status` (client-supplied) |
| `CurrencyEnum` | `USD`, `ZWG`, `ZAR` | `FeeStructure.currency`, `Invoice.currency`, `Payment.currency` (from its invoice) |
| `ResultStatus` | `PASS`, `FAIL` | `CourseworkResult.status`, `AnnualExamResult.status` (server-derived) |

## 6. Dates, numbers, casing

- Dates `yyyy-MM-dd` (`LocalDate`); timestamps ISO-8601 local date-time with fractional seconds.
- Amounts and marks are JSON numbers backed by `BigDecimal`; do not do money arithmetic in JS floats.
- `gender` on staff is a nullable single `Character` (`'M'`/`'F'`) and is returned as
  `fields.gender`; `type` is a `StaffType` name and is never null.
- Response names are exactly as listed in `11-resource-fields.md`: camelCase, no renaming layer.

## 7. Authentication, sessions and CSRF

Session-cookie auth: the browser holds a `SCHOOLSESSION` cookie (`HttpOnly`, `SameSite=Lax`,
30-minute timeout, `secure` when `SESSION_COOKIE_SECURE=true`) and never a token. The whole policy
is `security/SecurityConfig.java`; the endpoints are `/api/auth/**` in `controller/AuthController.java`.
They are the **second** exception to the envelope — a session is not a resource:

```json
{
  "id": 4,
  "username": "registrar",
  "role": "SCHOOL_ADMIN",
  "office": "SCHOOL",
  "zone": null,
  "school": { "id": 1, "label": "Demo Campus" },
  "studentId": null,
  "staffId": null,
  "classRepOf": [],
  "permissions": ["school-data:write", "attendance-sessions:write", "attendance-records:write", "users:write", "imports:write"],
  "provisionableRoles": ["LECTURER", "CLASS_REP", "STUDENT"]
}
```

| Endpoint | Request | Success | Failure |
| --- | --- | --- | --- |
| `POST /api/auth/login` | `{ "username": string, "password": string }` | `200` + the body above; opens the session and rotates its id | `401` `"Invalid username or password"` (same answer for unknown user and wrong password), `400` on a blank field |
| `GET /api/auth/me` | — | `200` + the body above | `401` |
| `POST /api/auth/logout` | — | `204`, the session is invalidated | `401` when there is no session |
| `GET /api/auth/csrf` | — | `204`, forces the `XSRF-TOKEN` cookie (see below) | — |

`role` is one of the seven canonical names (`enums/RoleEnum.java`, the only accepted `roles` names):
`SUPER_ADMIN`, `NATIONAL_ADMIN`, `ZONAL_ADMIN`, `SCHOOL_ADMIN`, `LECTURER`, `CLASS_REP`, `STUDENT`.
`GUARDIAN` was retired in D16 — `V4__super_admin_and_class_rep.sql` soft-deletes its role row and
deactivates the accounts that held it. `office` collapses the seven to four levels — `SYSTEM`,
`NATIONAL`, `ZONAL`, `SCHOOL` — and `zone`/`school` say which slice of it this session belongs to
(decision D12): a zonal administrator carries its zone, everyone below the national office carries a
school, and a system or national administrator carries neither (`null`). `studentId`/`staffId` name
the `students`/`staff` row behind the account (`null` unless the role has one) and `classRepOf`
lists the classes a class representative fills the register for as `[{id,label}]`, the label being
`Class - Academic year` and the id the class id (D17, D24) — empty for every other role.

`permissions` lists the write areas this session may act in — `zones:write`, `roles:write`,
`users:write`, `catalogue:write`, `schools:write`, `zone-schools:write`, `school-data:write`,
`attendance-sessions:write`, `attendance-records:write`, `results:write`, `imports:write`; a student gets
an empty list.
`provisionableRoles` lists the role names this account may hand out through `POST /api/users`
(`RoleEnum.canProvision`, D14/D16). The SPA uses both only to hide buttons and to fill a role picker;
every rule below is enforced on the server. The password is never returned anywhere; it is write-only on
`UserRequest` **and** on `PasswordResetRequest`, and login stores the principal in the session
*without* its BCrypt hash (`CurrentUser#withoutPassword`).

### Who may call what

| Rule | Matches |
| --- | --- |
| public | `POST /api/auth/login`, `GET /api/auth/csrf`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`, `/error` |
| any signed-in role | `GET /api/auth/me`, `POST /api/auth/logout` — the session, not a resource, so the write rules below do not apply |
| office only (any write) | `/api/users/**` — delegated: the super administrator may hand out every role except another super, national the zonal and school-level ones, zonal the school-level ones, school the lecturer/class-rep/student ones (`UserService`, D14/D16) |
| office only (any write) | `POST /api/imports/{resource}` — the rows are then checked per resource |
| **`SUPER_ADMIN` and the column's own roles** | **every** `POST`/`PUT`/`DELETE` under `/api/**` that belongs to a column — the break-glass administrator acts in every column of the matrix (D16, `enums/WriteArea.java`); the roles of each column are read off `RoleEnum.mayWrite(area)` in `SecurityConfig`, so no rule states them by hand and no column can forget the super administrator |
| `SUPER_ADMIN` only | `POST`/`PUT`/`DELETE` on `/api/roles/**` — the security perimeter itself: no column grants role writes to anyone else (D16) |
| `NATIONAL_ADMIN` | `POST`/`PUT`/`DELETE` on the national catalogue: `/api/zones/**`, `/api/academic-years/**`, `/api/terms/**`, `/api/programmes/**`, `/api/courses/**`, `/api/fee-types/**`, `/api/fee-structures/**` |
| `ZONAL_ADMIN` | `POST`/`PUT`/`DELETE` on `/api/schools/**` |
| `NATIONAL_ADMIN` or `ZONAL_ADMIN` | `PUT /api/zones/{zoneId}/schools/{schoolId}` — the zone-to-school mapping, a column of its own (`zone-schools:write`, D21): the national office may move a school into a zone although `/api/schools/**` stays the zonal office's, and the school office is refused. Its rule sits **before** the `/api/zones/**` row above in `SecurityConfig`, so a zonal caller reaches it |
| `SCHOOL_ADMIN` | `POST`/`PUT`/`DELETE` on `/api/school-classes/**`, `/api/class-courses/**`, `/api/students/**`, `/api/staff/**`, `/api/student-enrollments/**`, `/api/invoices/**`, `/api/payments/**` — the people, the classes and the money |
| `SCHOOL_ADMIN` or `LECTURER` | `POST`/`PUT`/`DELETE` on `/api/attendance-sessions/**` — a register is opened by the office or by the lecturer teaching the course |
| those two or `CLASS_REP` | `POST`/`PUT`/`DELETE` on `/api/attendance-records/**` — those three, or the class representative of that class for that academic year (D17) |
| `LECTURER` | `POST`/`PUT`/`DELETE` on `/api/coursework-results/**`, `/api/annual-exam-results/**` — marks are the lecturer's own (D16) |
| nobody (`403`) | any other write under `/api/**` — a new resource must be given a writer office in `SecurityConfig`; there is no "signed in may write" fallback |
| any signed-in role | `GET` on every other `/api/**` path, `/api/imports` and `/api/imports/{resource}` included |

Each resource has exactly one writer column: a school office cannot edit the national calendar, the
national office cannot edit a school's students, and the school office can no longer override a mark
(D16). The attendance columns are the exception that proves the rule — they name the lecturer and the
class representative beside the office, because whoever holds a register is not whoever administers the
school (D17). The zone-to-school mapping is the one column two offices share (D21): its own write
(`zone-schools:write`) rather than a widened `schools:write`, because a rule still reads exactly one
column and widening the schools column would have handed the national office the whole school row.
Reads stay open so the lower levels can work against the upper level's reference data.

The columns are modelled once, in `enums/WriteArea.java`: `RoleEnum.mayWrite(area)` says who fills one,
`RoleEnum.permissions()` is derived from it (so `/api/auth/me` and the chain can never disagree), and the
super administrator writes all of them by definition. `RolePermissionTests` fails when a column arrives
without a writer or without the super administrator.

Row-level scoping — *which rows* of a resource a caller may touch (this school, this zone) — is **not**
implemented yet: that is the open half of track T1c in `ROADMAP.md`. Today an office of a level sees and
writes the whole level; do not rely on anything finer.

One rule is enforced, and every school-office write shares it (D19, `security/SessionCampus`): the
**campus comes from the session, not from the body**. A school office has no campus picker: its students,
staff, classes, accounts and import rows take its own school whether or not the body names one, naming
another campus is a `403`, and a row that already sits in another campus is refused rather than quietly
moved. An office above a school — the system, national and zonal offices — still names the campus in the
body. A call with no session at all (a service call from a test, the dev seed) falls back to what it was
given. Reads stay open: every campus is still listed to every role and the `School` facet still offers
every school; narrowing those is the next T1c slice.

A person record **brings its own sign-in account** (D22). `POST /api/students` and `POST /api/staff`
need no `userId`: left out, the server creates the account in the same transaction and answers it as
`fields.user` (`Ref` → username) — username `first initial + surname` (`John Smith` → `jsmith`,
lower-cased, letters and digits only, `2`, `3`, … appended when the name is taken), password
`password@123` (`UserService.INITIAL_PERSON_PASSWORD`, BCrypt-hashed and never echoed in any response),
role `STUDENT` for a student and `LECTURER` for every `StaffType` (the importer's rule, D20), on the
profile's campus. A `userId` that is named still links that existing account, an update that names none
keeps the account the person already has, and the account is created **after** the campus is resolved so
a `400`/`403` refused profile leaves none behind (`SchoolScopeWorkflowTests`). The reset stays
`POST /api/users/{id}/password`. `frontend/src/api/users.ts#PERSON_INITIAL_PASSWORD` mirrors the
constant for the forms; the importer's `username`/`password` columns (§8) are unaffected.

### CSRF

- Every `POST`/`PUT`/`DELETE` needs the `X-XSRF-TOKEN` header echoing the `XSRF-TOKEN` cookie
  value. The header wins over the `_csrf` form/query parameter. A missing or stale value is a `403`.
- The cookie is deliberately **not** `HttpOnly` so the SPA can read it (`CookieCsrfTokenRepository`
  + `SpaCsrfTokenRequestHandler`); the login request itself is CSRF-protected, so the SPA calls
  `GET /api/auth/csrf` on boot and before its first write.
- `GET /api/auth/csrf` answers `204` and guarantees the token is there before the SPA's first write.
  It does **not** save a token of its own: `SpaCsrfTokenRequestHandler` resolves the deferred token
  eagerly, so the chain is what writes `XSRF-TOKEN` (on the anonymous `401` too), and a second
  `Set-Cookie` for the same name would leave the browser keeping one value while the SPA echoed the
  other.

### Sessions end early when the account changes

A soft delete of a user, a password reset (`POST /api/users/{id}/password`) or a role change marks
every live session of that account expired (`security/SessionRevoker`), and
`security/RevokedSessionFilter` answers its next request with the anonymous `401` instead of waiting
for the timeout.

### First start

The seven canonical roles are always seeded (`security/RolesBootstrap`, `@Order(1)`), and a role row the
enum no longer knows is soft-deleted on the same pass — that is how a database created before D16 loses
`GUARDIAN` without anyone running SQL. A **super administrator** is created from two properties the
environment fills: `APP_BOOTSTRAP_ADMIN_USERNAME` / `APP_BOOTSTRAP_ADMIN_PASSWORD`. While an active super
administrator exists nothing is created; if the configured username already exists under another role it
is promoted instead (the variable is the declaration of the platform administrator) and its password is
left alone. Without the properties the default profile starts with roles but no accounts.

The local `dev` profile (`application-dev.properties`, started by `mvn spring-boot:run` through the
`spring-boot-maven-plugin` configuration in `pom.xml`) fills the same two properties with
`superadmin` / `Superadmin@123` and adds one login per role (`security/DevSeedRunner`, `@Order(2)`,
decision D15), so every column of the writer matrix above can be tried in the SPA:

| Account | Role | Scope | May write |
| --- | --- | --- | --- |
| `superadmin` / `Superadmin@123` | `SUPER_ADMIN` | — | every column, the roles and the accounts included |
| `nationaladmin` / `Nationaladmin@123` | `NATIONAL_ADMIN` | — | the national catalogue, its zones, the zone-to-school mapping, accounts and imports |
| `zonaladmin` / `Zonaladmin@123` | `ZONAL_ADMIN` | Demo Zone | schools, the zone-to-school mapping, school-level accounts |
| `schooladmin` / `Schooladmin@123` | `SCHOOL_ADMIN` | Demo Campus | the school's data, its people, the register |
| `lecturer1` / `Lecturer1@123` | `LECTURER` | Demo Campus | marks, attendance sessions and records |
| `classrep1` / `Classrep1@123` | `CLASS_REP` | Demo Campus | attendance records only |
| `student1` / `Student1@123` | `STUDENT` | Demo Campus | nothing — reads only |

The extra accounts are `app.seed.*` properties in the form `username:password`; an empty value seeds
nothing for that role, and each account is created only while its username is still free, so a second
boot adds nothing. A packaged jar carries no profile, so a deployment still exports the two bootstrap
variables — and `dev` must never be active on a server, because its passwords are in the repository on
purpose.

## 8. Bulk import

An administrator can load the records a school already keeps in a spreadsheet instead of typing them.
Source: `controller/ImportController.java` + `service/ImportService.java`; the screen is
`/system/imports` (`specs/30-frontend-architecture.md`, *Bulk import*). Neither body is the envelope
(see §1).

| Endpoint | Request | Success |
| --- | --- | --- |
| `GET /api/imports` | — | `200` + `ImportCatalog` |
| `POST /api/imports/{resource}` | `ImportRequest` | `200` + `ImportReport` |

**The file never leaves the browser.** The caller parses its CSV, sends every cell as text keyed by a
column the catalog declared, and the server coerces the text itself — so the endpoint works for any
source (a spreadsheet export later) and the validation rules stay the ones the CRUD endpoints already
enforce. `{resource}` is a catalog name: `schools`, `programmes`, `courses`, `students`, `staff`.

### The catalog

```json
{ "resources": [
  { "resource": "schools", "label": "Schools",
    "columns": [ { "name": "name", "required": true, "type": "TEXT",
                   "example": "Main Campus", "allowed": [], "defaultValue": null },
                 { "name": "status", "required": false, "type": "ENUM",
                   "example": "ACTIVE", "allowed": ["ACTIVE", "INACTIVE"],
                   "defaultValue": "ACTIVE" } ] } ] }
```

- `resources` is in the order the files must be imported: a later file looks an earlier one up by name
  or code.
- `type` is `TEXT`, `EMAIL`, `INTEGER`, `CHARACTER`, `ENUM` or `PASSWORD`. It only tells the client how
  to render and mask a cell — the server always receives text.
- `allowed` lists the legal values of an `ENUM` column and is empty otherwise.
- `defaultValue` is what a blank cell becomes. A blank cell in a `required` column without one fails
  the row; a blank optional cell is left out of the request so the resource's own default applies.

### Columns per resource

| `{resource}` | Required columns | Optional columns | Checked for duplicates in the file |
| --- | --- | --- | --- |
| `schools` | `name` | `email`, `phoneNumber`, `address`, `status` (`ACTIVE`/`INACTIVE`, blank → `ACTIVE`) | — |
| `programmes` | `code`, `name`, `durationYears` | — | `code` |
| `courses` | `code`, `name` | — | `code` |
| `students` | `firstName`, `surname`, `email`, `schoolName`, `username`, `password` | `address`, `phoneNumber` | `email`, `username` |
| `staff` | `firstName`, `lastName`, `email`, `schoolName`, `username`, `password` | `gender` (`M`/`F`), `phoneNumber` | `username` |

- **References are names, not ids.** `schoolName` must match exactly one active school,
  case-insensitively: no match is `"School not found: <name>"`, several are
  `"Schools named <name> are ambiguous (2); rename one first"` (the schema does not make names unique,
  so a guess is never made).
- **A school office imports into its own campus.** `schoolName` is still a required column, but for a
  school office it can only name that office's own school: a row naming another campus is one `FAILED`
  row (`"A school office imports its own school"`) and leaves no profile and no account behind (D19,
  §7). The account a kept row creates belongs to the row's school — the same campus as the profile —
  instead of to no school at all.
- **A person row brings its own account.** A student or staff row carries `username`/`password` because
  the importer is the one path that takes the credentials from the caller (a typed create derives them
  from the names, D22); the account is created with the role fixed per resource
  (`STUDENT` / `LECTURER`) — never a column, so an import can hand out no other role. Account and
  profile share the row's transaction: a rejected profile leaves no user behind. The `staff` target
  therefore carries no `type` column and always creates a `LECTURER` row: an accountant or the school
  office would need the matching role, and that is provisioning (`/api/users`), not a spreadsheet.
- **The cells are the `*Request` fields.** Coercion happens first (integers, one-letter `gender`, an
  upper-cased `ENUM`), then the same bean validation the controller applies, so a file cannot carry a
  value the API would reject. `11-resource-fields.md` says what each column means.

### The request

```json
{ "dryRun": true,
  "rows": [ { "rowNumber": 2, "values": { "name": "Main Campus", "email": "info@maincampus.example" } } ] }
```

- `rowNumber` is the 1-based line in the file (the header is line 1) and is echoed in the report, so
  the operator can find the line to fix.
- Unknown column names in `values` are ignored, so a wider file is not an error.
- `dryRun: true` runs every row through the same statements and constraints **and rolls each row back**
  — the verdicts are the commit's verdicts, nothing is written. A commit keeps the passing rows.
- A call that cannot be reported row by row is a `400` for the whole request: unknown resource
  (`"Unknown import resource: x; expected one of schools, programmes, …"`), no rows
  (`"Import needs at least one row"`), more than 500 rows
  (`"Import is limited to 500 rows per request; split the file"`).

### The report

```json
{ "resource": "schools", "dryRun": true, "total": 2, "valid": 1, "created": 0, "failed": 1,
  "rows": [
    { "rowNumber": 2, "status": "VALID", "id": 7, "message": null, "fieldErrors": {} },
    { "rowNumber": 3, "status": "FAILED", "id": null, "message": "name is required", "fieldErrors": {} } ] }
```

- `status` is `VALID` (dry run: would have been created), `CREATED` (committed, `id` is the new record)
  or `FAILED` (`message`, plus `fieldErrors` `field → message` when bean validation refused the row).
- `total` counts the rows sent; `valid`, `created` and `failed` count them by status.
- A `VALID` row's `id` is the id the row had allocated before the rollback: it is not a record, and the
  real commit allocates ids again.
- Every row runs in its own transaction, so one bad row is reported and rolled back while the rows
  around it commit — a corrected file can be imported again.
- Duplicates **inside one file** are caught before the database: `"Duplicate email in file (row 4)"`
  names the line that already claimed the value.
- A failure message is the same text the CRUD endpoint returns (`"Course code already exists"`, a
  `404`'s `"Student not found: 5"`, `"The operation conflicts with existing data"`), except an
  unexpected failure, which is `"Unexpected server error"` and logged server-side.
- No cell value is ever echoed: a row is named by its number and the id it created, so a password
  cannot leak through a report.

`GET /api/imports` needs a session; `POST /api/imports/{resource}` is an office write behind
`X-XSRF-TOKEN` like every other unsafe method (§7) — the controller declares no security rules of its
own.

## 9. Billing run

One term's invoice for every enrolled student of a school (or a few of its classes) — decisions D19, D24.
The campus is the caller's own for a school office: it comes from the session, not from the body.
Source: `POST /api/invoices/bulk` in `controller/InvoiceController.java` +
`service/InvoiceBillingService.java`; the screen is `/finance/invoices/billing`
(`30-frontend-architecture.md`, *Billing run*). The body is not the envelope (see §1).

| Endpoint | Request | Success |
| --- | --- | --- |
| `POST /api/invoices/bulk` | `BulkInvoiceRequest` | `200` + `BulkInvoiceReport` |

**Why the server resolves the roster.** A page holds at most 100 rows, so the browser cannot enumerate a
school. The request names a campus — or, from a school office, omits it and lets the session say which —
plus optionally a few of its classes; the server reads the enrollments of those classes for the term's
academic year and `studentIds` only narrows that result (D24: a class is a static row, so the term's year
picks which enrolment of it is billed). Only an `ENROLLED` student of the term's academic year is billed —
one-off cases stay on `POST /api/invoices`, which is unchanged.

**Why the campus comes from the session.** A request body cannot say who is asking, so `schoolId` is a
hint, never an authority: a school office bills the campus its session carries, and naming another one is
a `403` rather than a silently ignored field. This was the first enforced slice of the row-level scoping
the role hierarchy promises (`ROADMAP` T1c); `security/SessionCampus` now applies the same rule to every
other school-office write (§7), and what is still open is the read side.

```json
{ "dryRun": true,
  "termId": 4, "currency": "USD",
  "items": [ { "feeTypeId": 2 }, { "feeTypeId": 3, "amount": 15.00, "quantity": 3 } ],
  "selector": { "schoolId": 1, "schoolClassIds": [7, 8] },
  "studentIds": [42, 43],
  "onExisting": "SKIP" }
```

- `termId`, `currency` and `items` are required; `items` is non-empty.
- `selector` is a campus plus optional classes. `schoolId` is optional: it defaults to the caller's own
  school, a school office that names another campus is a `403` (`"A school office bills its own school"`),
  and an office with no school of its own — the system administrator — must name one (`400 "A billing run
  needs a school"`). An empty or absent `schoolClassIds` means "the whole campus in the term's academic
  year"; a class outside that campus, soft-deleted, or one whose start-to-end range does not include the
  term's academic year is refused as one batch-level error (`404 "School class not found: 7"`,
  `400 "Class 7 belongs to another school"`, `400 "Class 7 is not part of the term's academic year"`)
  instead of a silent retarget.
- `studentIds` narrows the resolved roster. An id the selector does not resolve is reported as a `FAILED`
  row (`"Not enrolled in the selected classes"`, `"Not enrolled for this term"`) — never dropped. A
  student of another campus is `FAILED "Student belongs to another school"` even when named directly, so
  the narrow list cannot be used to cross campuses; the enrollment messages above win only when the
  student is not enrolled for that term at all.
- A line **without** `amount` takes the national price list (`fee_structures`, D13) as its unit price.
  The same quantity and resolved unit price apply to that line on every student's invoice. Later
  price-list changes do not rewrite issued invoices. A fee type with no price stops the whole run.
- `onExisting` is `SKIP` (the default) or `FAIL`. Neither the schema nor the API forbids two invoices for
  one `(student, term)`, so this is a per-request policy, not a unique index: `SKIP` makes a re-run after
  a partial failure bill exactly the students still missing an invoice.
- `dryRun: true` sends every student through the same `InvoiceService.create` and rolls each row back.

### The report

```json
{ "dryRun": false, "termId": 4, "currency": "USD",
  "total": 2, "valid": 0, "created": 1, "skipped": 1, "failed": 0,
  "rows": [
    { "studentId": 42, "studentLabel": "STU-1A2B3C4D Jane Doe", "status": "CREATED",
      "invoiceId": 91, "invoiceNumber": "INV-77C1D204", "message": null },
    { "studentId": 43, "studentLabel": "STU-55AA66BB John Moyo", "status": "SKIPPED",
      "invoiceId": 88, "invoiceNumber": "INV-11EE22FF", "message": "Already billed for this term" } ] }
```

- `status` is `VALID` (dry run: would have been created), `CREATED` (`invoiceId`/`invoiceNumber` are the
  new invoice), `SKIPPED` (an invoice already exists and nothing was written) or `FAILED` (not billed;
  `message` says what a person has to fix).
- `total` counts the rows reported; `valid`, `created`, `skipped` and `failed` count them by status.
- Every student runs in its own transaction through `InvoiceService.create` — the same write path and the
  same messages as a typed create — after a pessimistic lock on the student row, so two clerks running
  the same batch serialise instead of both finding "no invoice yet".
- Batch-level `400`s: no fee line (`"A billing run needs at least one fee line"`), neither selector nor
  student (`"A billing run needs a school or at least one student"`), a selector that names no campus for
  an office that has none (`"A billing run needs a school"`), a missing price
  (`"No USD price for TUITION; add it to the price list or give the line an amount"`) and more than 500
  students (`"A billing run is limited to 500 students per request; narrow the selection"` —
  `InvoiceBillingService.MAX_STUDENTS`, mirroring `ImportService.MAX_ROWS`).

`POST /api/invoices/bulk` sits under `/api/invoices/**` and is therefore the school office's write
(`SecurityConfig`, §7) behind `X-XSRF-TOKEN`; no security rule was added for it. The `403` above is the
one refusal that is not per row: it is the whole batch saying "that campus is not yours", and it arrives
before a single student is read.

## 10. Continuous enrollment, class history and progression

An initial enrollment names the student, programme, starting academic year, study level and class.
Only one enrollment can be active per student. The enrollment list returns the latest annual row
per continuous enrollment. `GET /api/student-enrollments/years` lists all annual rows for mark entry;
annual exam results continue to use the annual row ID as `studentEnrollmentId`.

`GET /api/student-enrollments/{id}/history` returns `{ assignments, years }`. Assignment dates are
inclusive at the start and exclusive at the end. Attendance rosters use the session date
(`GET /api/attendance-sessions/{id}/roster`), coursework and exam eligibility use overlap with the
offering term, and billing uses the first eligible assignment in the term.

School-office writes use the student's campus. POST `/{id}/transfer` takes
`{schoolClassId, effectiveDate}`; `/{id}/interrupt` takes `{status, effectiveDate}` with
`DEFERRED` or `WITHDRAWN`; `/{id}/re-enroll` takes the initial enrollment payload and links the
return to the interrupted enrollment. `/{id}/reconcile` accepts the transfer payload to resolve
incomplete legacy class history. `/{id}/representative` takes `{assigned}` for the current class.
Term placement writes and generic enrollment update/delete are retired.

`POST /api/student-enrollments/bulk` accepts `{dryRun, schoolId?, academicYearId, programmeId,
studyYear, enrollmentDate?, students[]}`. Each student is `{studentId, schoolClassId}`. A request
contains 1–500 rows. Each row uses the same validations as single enrollment and commits independently.
Dry runs roll back the same writes. The report retains `VALID`, `CREATED`, `SKIPPED`, and `FAILED`
per row, including the enrollment ID when available.

Once every distinct eligible annual course has a passing result, progression creates the next
year's study record or completes the enrollment at the final level. The pass mark is 50%.
Missing calendar years leave the decision awaiting the next year. A later invalidation opens a
review while retaining the applied outcome. A school office resolves reviews at
`POST /api/progression-reviews/{id}/resolve` with `{action, reason}`; `REVERSE` requires the
absence of dependent academic and billing records.

## 11. Role dashboard

`GET /api/dashboard` is a signed-in snapshot for the current role. It returns
`{ role, scope, term, metrics, sections }`. `term` is a reference or null, each metric is
`{ label, value }` with a display-ready string value, and each section is
`{ title, emptyMessage, rows }`. Rows have `label`, `detail` and an optional
`attendanceSessionId` for a register link or `count` for a zone or school comparison.
Each section contains up to five rows.

The server derives scope from the live account, linked person and current class assignment.
System and national offices see network summaries, zonal offices see their zone, school offices
see their campus, lecturers see their own offerings, representatives see their class, and learners
see their own records. The endpoint takes no scope parameters. Missing scope produces an empty
dashboard for that account. Outstanding balances are grouped by currency. Registers use the roster
on the session date and omit upcoming sessions. When there is no active current term, term-based
panels are omitted and other summaries remain available.
