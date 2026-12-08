# 10 — API contract

Last verified: 2026-12-08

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
totalAmount, amountPaid, balance, status, items: [{ id, feeType: Reference, amount }], audit }`.

This is a deliberate exception, not a gap (decision D3 in `ROADMAP.md`): an invoice is an aggregate
whose items and derived totals belong to the row, so `/finance/invoices` models the flat shape
explicitly in `frontend/src/api/invoices.ts` instead of the frontend carrying two readers. Every new
resource still returns the envelope.

`/api/auth/**` returns `AuthUserResponse` = `{ id, username, role }` instead of the envelope — a
session is not a resource. Details in §7.

## 2. Verbs and status codes

| Action | Request | Success |
| --- | --- | --- |
| List | `GET /api/<resource>?page&size&sort&<filters>` | `200` |
| Read | `GET /api/<resource>/{id}` | `200`, or `404` |
| Create | `POST /api/<resource>` body = `*Request` | `201` + created resource |
| Update | `PUT /api/<resource>/{id}` body = `*Request` (full replacement) | `200` + updated resource |
| Delete | `DELETE /api/<resource>/{id}` | `204`, empty body — **soft delete** |
| Invoice items | `GET /api/invoices/{invoiceId}/items` | `200` + `ResourceResponse[]` (`invoiceItem`) |

`PUT` is a full replacement, not a patch. Unknown JSON properties are ignored by Jackson
defaults. There are no `PATCH` endpoints.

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
| `classAcademicYearId` | long | — | idem |
| `courseId` | long | — | idem |
| `lecturerId` | long | — | idem |
| `status` | string | — | Enum name, case-insensitive (`paid`), or `true`/`false` for `attendance-records`. Unknown value → `400`. |

Filters a resource does not declare are accepted and **ignored** (they are part of the shared
base signature). Never rely on a filter the matrix does not list.

### Filter/sort matrix

| Resource | Declared filters | Sortable fields (plus `id`, `createdAt`, `updatedAt`) |
| --- | --- | --- |
| `schools` | — | `name`, `status` |
| `roles` | — | `name` |
| `users` | — | `username` |
| `academic-years` | `schoolId` | `name`, `startDate`, `endDate` |
| `terms` | `schoolId` (via academic year), `academicYearId`, `termId` (row id) | `name`, `termNumber`, `startDate`, `endDate` |
| `programmes` | — | `code`, `name`, `durationYears` |
| `courses` | — | `code`, `name` |
| `school-classes` | `schoolId` | `name` |
| `class-academic-years` | `schoolId` (via class), `schoolClassId`, `academicYearId` | `studyYear` |
| `lecturers` | `schoolId` | `firstName`, `lastName`, `email` |
| `students` | `schoolId`, `studentId` (row id) | `firstName`, `surname`, `email`, `studentNumber` |
| `student-enrollments` | `schoolId` (via student), `studentId`, `classAcademicYearId`, `status` | `enrollmentDate`, `status` |
| `class-courses` | `schoolId` (via class), `classCourseId` (row id), `classAcademicYearId`, `courseId`, `lecturerId` | `course.name`, `lecturer.lastName`, `classAcademicYear.studyYear` |
| `attendance-sessions` | `schoolId`, `termId`, `classCourseId` | `sessionDate` |
| `attendance-records` | `schoolId`, `studentId`, `attendanceSessionId`, `status` (`true`/`false`) | `status` |
| `coursework-results` | `schoolId`, `studentId`, `termId`, `classCourseId`, `status` (`ResultStatus`) | `mark`, `maxMark`, `status` |
| `annual-exam-results` | `schoolId`, `studentId`, `classCourseId`, `status` (`ResultStatus`) | `mark`, `maxMark`, `status` |
| `fee-types` | — | `code`, `name` |
| `fee-structures` | `schoolId` | `amount`, `currency` |
| `invoices` | `schoolId`, `studentId`, `termId`, `status` (`InvoiceStatus`) | `invoiceNumber`, `totalAmount`, `amountPaid`, `balance`, `status` |
| `payments` | `schoolId`, `invoiceId`, `status` (`PaymentStatus`) | `receiptNumber`, `amount`, `status` |

The frontend mirrors the sort allow-lists in the `sort` regex of each route's
`validateSearch` (see `31-frontend-backend-sync.md`). A sort key may be **dotted** (`course.name`): it
is a JPA property path on the resource's own entity, so ordering happens on the related row.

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
| `403` | Signed in, but the action is admin-only | `"You do not have permission to perform this action"` |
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
| `StatusEnum` | `ACTIVE`, `INACTIVE` | `School.status` |
| `EnrollmentStatus` | `ENROLLED`, `COMPLETED`, `WITHDRAWN` | `StudentEnrollment.status` |
| `InvoiceStatus` | `UNPAID`, `PARTIALLY_PAID`, `PAID` | `Invoice.status` (server-derived) |
| `PaymentStatus` | `PENDING`, `COMPLETED`, `FAILED` | `Payment.status` (client-supplied) |
| `CurrencyEnum` | `USD`, `ZWG`, `ZAR` | `FeeStructure.currency`, `Invoice.currency`, `Payment.currency` (from its invoice) |
| `ResultStatus` | `PASS`, `FAIL` | `CourseworkResult.status`, `AnnualExamResult.status` (server-derived) |

## 6. Dates, numbers, casing

- Dates `yyyy-MM-dd` (`LocalDate`); timestamps ISO-8601 local date-time with fractional seconds.
- Amounts and marks are JSON numbers backed by `BigDecimal`; do not do money arithmetic in JS floats.
- `gender` on lecturers is a nullable single `Character` (`'M'`/`'F'`) and is returned as
  `fields.gender`.
- Response names are exactly as listed in `11-resource-fields.md`: camelCase, no renaming layer.

## 7. Authentication, sessions and CSRF

Session-cookie auth: the browser holds a `SCHOOLSESSION` cookie (`HttpOnly`, `SameSite=Lax`,
30-minute timeout, `secure` when `SESSION_COOKIE_SECURE=true`) and never a token. The whole policy
is `security/SecurityConfig.java`; the endpoints are `/api/auth/**` in `controller/AuthController.java`.
They are the **second** exception to the envelope — a session is not a resource:

```json
{ "id": 4, "username": "registrar", "role": "ADMIN" }
```

| Endpoint | Request | Success | Failure |
| --- | --- | --- | --- |
| `POST /api/auth/login` | `{ "username": string, "password": string }` | `200` + the body above; opens the session and rotates its id | `401` `"Invalid username or password"` (same answer for unknown user and wrong password), `400` on a blank field |
| `GET /api/auth/me` | — | `200` + the body above | `401` |
| `POST /api/auth/logout` | — | `204`, the session is invalidated | `401` when there is no session |
| `GET /api/auth/csrf` | — | `204`, forces the `XSRF-TOKEN` cookie (see below) | — |

`role` is one of `ADMIN`, `LECTURER`, `STUDENT`, `GUARDIAN` (`enums/RoleEnum.java`, the only
accepted `roles` names). The password is never returned anywhere; it is write-only on
`UserRequest` **and** on `PasswordResetRequest`, and login stores the principal in the session
*without* its BCrypt hash (`CurrentUser#withoutPassword`).

### Who may call what

| Rule | Matches |
| --- | --- |
| public | `POST /api/auth/login`, `GET /api/auth/csrf`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`, `/error` |
| any signed-in role | `GET /api/auth/me`, `POST /api/auth/logout` — the session, not a resource, so the write rule below does not apply |
| admin only, every verb | `/api/users/**` (including `POST /api/users/{id}/password`), `/api/roles/**` |
| admin only | `POST`/`PUT`/`DELETE` on any other `/api/**` path |
| any signed-in role | `GET` on any other `/api/**` path |

Row-level scoping (a lecturer sees only their own classes, a guardian only their invoices) is **not**
implemented — that is the open half of track T1 in `ROADMAP.md`. Do not rely on it.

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

The four canonical roles are always seeded (`security/RolesBootstrap`). An administrator is created
only while **no active admin exists**, from two properties the environment fills:
`APP_BOOTSTRAP_ADMIN_USERNAME` / `APP_BOOTSTRAP_ADMIN_PASSWORD`. Without them the default profile
starts with roles but no accounts — nothing is created and nothing is overwritten.

The local `dev` profile (`application-dev.properties`, started by `mvn spring-boot:run` through the
`spring-boot-maven-plugin` configuration in `pom.xml`) fills the same two properties with
`superadmin` / `Superadmin@123`, so a fresh database is usable from the SPA immediately. A packaged
jar carries no profile, so a deployment still exports the variables — and `dev` must never be active
on a server, because its password is in the repository on purpose.


