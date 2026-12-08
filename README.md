# AMFCC School Management System

> Academics, attendance, results and finance for AMFCC — a part-time college — in one
> Spring Boot REST API plus one React admin SPA.

![Java](https://img.shields.io/badge/Java-25-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F)
![React](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6)
![Database](https://img.shields.io/badge/Database-MariaDB-003545)
![Schema](https://img.shields.io/badge/Schema-Flyway-CC0200)
![Tests](https://img.shields.io/badge/backend%20tests-14%20passing-brightgreen)

## Contents

| Section | Section |
| --- | --- |
| [1. About AMFCC](#1-about-amfcc) | [9. Domain model](#9-domain-model) |
| [2. Features](#2-features) | [10. Data and migrations](#10-data-and-migrations) |
| [3. Architecture](#3-architecture) | [11. Testing and quality gates](#11-testing-and-quality-gates) |
| [4. Tech stack](#4-tech-stack) | [12. Roadmap and known limitations](#12-roadmap-and-known-limitations) |
| [5. Repository layout](#5-repository-layout) | [13. Documentation](#13-documentation) |
| [6. Getting started](#6-getting-started) | [14. Contributing](#14-contributing) |
| [7. Configuration](#7-configuration) | [15. Credits and licence](#15-credits-and-licence) |
| [8. API at a glance](#8-api-at-a-glance) | |

## 1. About AMFCC

AMFCC is a part-time college. Its administration has to answer three questions at any point in the
year: **who is enrolled in what**, **who attended and what did they score**, and **who owes the
college money**. This system models exactly that spine:

- a **school** (campus) owns academic years, programmes, classes, lecturers, students and fees;
- an **academic year** is split into **terms**;
- a class runs for an academic year as a **class-academic-year** (carrying its `studyYear`), and
  each course taught in it is a **class-course** = (class-academic-year, course, lecturer);
- a **student-enrollment** places a student in a class-academic-year;
- an **attendance session** (class-course + term + date) carries one **attendance record** per
  student, while **coursework results** and **annual exam results** carry marks and a pass/fail
  status;
- **fee types** and **fee structures** feed **invoices** (with line items), which are settled by
  **payments**. An invoice's total, paid amount, balance and status are always derived by the
  server — never typed in by hand.

Intended users: the registrar/administrator (everything), lecturers (attendance and results for
their own courses) and students or guardians (read-only invoices).

> **Status.** The API for all of the above is implemented, and so is every screen. `/` is a group
> launcher (Academics · People · Finance · System) behind a sign-in page; each group owns a sidebar
> and its modules are real: the academics catalogue — schools, programmes, courses (+ offerings),
> academic years (+ terms), classes (+ class years) — the people directory — students, lecturers,
> enrollments, attendance (+ records), results (+ annual exams) — the finance catalogue — fee types
> and fee structures, invoices, payments — and `/system/users-and-roles`. The API is
> **session-cookie authenticated**: reads need a signed-in user, writes (and `/api/users`,
> `/api/roles`) need the `ADMIN` role, and unsafe methods carry the `X-XSRF-TOKEN` header
> ([§8.8](#88-authentication-and-csrf)). The SPA signs in at `/sign-in` and bounces an anonymous
> visitor there from any URL; `mvn spring-boot:run` seeds `superadmin` / `Superadmin@123` locally
> ([§6.3](#63-backend)), so you can open the UI instead of using `curl`.

## 2. Features

Status legend: **API** = complete and tested REST endpoints · **UI** = a real screen exists in
`frontend/` (`✔`).

### Academics and calendar

| Capability | API | UI |
| --- | --- | --- |
| Campuses / schools with contact details and `ACTIVE`/`INACTIVE` status | `/api/schools` | **✔** |
| Academic years per school, split into numbered terms with date ranges | `/api/academic-years`, `/api/terms` | **✔** |
| Programmes (`code`, `durationYears`) and courses (`code`) | `/api/programmes`, `/api/courses` | **✔** |
| Classes with a start/end academic year | `/api/school-classes` | **✔** |
| A class running in a specific academic year (`studyYear` within the programme duration) | `/api/class-academic-years` | **✔** |
| Teaching assignments: class-academic-year + course + lecturer | `/api/class-courses` | **✔** |

### People

| Capability | API | UI |
| --- | --- | --- |
| Students with student number, contact details, school and optional login | `/api/students` | **✔** |
| Lecturers with contact details, gender, school and optional login | `/api/lecturers` | **✔** |
| Enrolments of students into class-academic-years, with `ENROLLED`/`COMPLETED`/`WITHDRAWN` | `/api/student-enrollments` | **✔** |
| Users (write-only BCrypt password) and roles | `/api/users`, `/api/roles` | **✔** |

### Teaching and assessment

| Capability | API | UI |
| --- | --- | --- |
| Attendance sessions per class-course, term and date | `/api/attendance-sessions` | **✔** |
| Attendance records per student per session (present / absent) | `/api/attendance-records` | **✔** |
| Coursework results per student, class-course and term, with `PASS`/`FAIL` | `/api/coursework-results` | **✔** |
| Annual exam results per student and class-course | `/api/annual-exam-results` | **✔** |

### Finance

| Capability | API | UI |
| --- | --- | --- |
| Fee types (catalogue) and fee structures (amount + currency per school) | `/api/fee-types`, `/api/fee-structures` | **✔** |
| Invoices with line items; totals, balance and status derived server-side | `/api/invoices`, `/api/invoices/{id}/items` | **✔** |
| Payments against invoices, auto-generated receipt numbers, invoice recalculated on change | `/api/payments` | **✔** |

### Platform-wide behaviour

| Capability | Status |
| --- | --- |
| One response envelope for every resource, paging + allow-listed sorting, shared filters | **done** |
| Soft delete (`204`, rows kept with `active = false`) | **done** |
| Consistent JSON errors (`400` / `404` / `409` / `401` / `403`) including bean-validation field maps | **done** |
| Session-cookie login (`/api/auth/login`, `/me`, `/logout`, `/csrf`), CSRF header, `ADMIN`-only writes | **done** |
| OpenAPI docs (`/swagger-ui.html`, `/v3/api-docs`) | **done** |
| H2-backed integration tests that replay the real migrations | **done** (27 tests) |
| Row-level scoping (lecturer → own classes, guardian → own invoices), per-role UI, dashboard API, reports | **not built yet** — see [section 12](#12-roadmap-and-known-limitations) |

## 3. Architecture

Two deployables, one contract:

```
┌───────────────────────────┐       /api (JSON)      ┌────────────────────────────┐
│ React SPA (Vite)          │ ─────────────────────► │ Spring Boot API            │
│ localhost:5173 (dev)      │ ◄───────────────────── │ localhost:8080             │
│ TanStack Router + Query   │                        │ controller → service       │
└───────────────────────────┘                        │ → repository → JPA         │
                                                     └───────────┬────────────────┘
                                                                 │ JDBC
                                                     ┌───────────▼────────────────┐
                                                     │ MariaDB                    │
                                                     │ schema owned by Flyway     │
                                                     │ (src/main/resources/       │
                                                     │  db/migration/*.sql)       │
                                                     └────────────────────────────┘
```

How a request flows:

1. `BaseCrudController` parses `page` / `size` / `sort` / filters into `QueryParameters`.
2. `BaseCrudService` runs the query through JPA `Specifications`, adding locks and checks where the
   resource needs them.
3. Per-resource services and `DomainSupport` enforce the business rules and throw
   `BusinessValidationException`, `NotFoundException` or `ConflictException`.
4. `EntityMapper` builds `ResourceResponse{ id, resource, fields, audit }`; `ApiExceptionHandler`
   turns exceptions into one JSON error shape.

Because every list and read uses the same envelope (and collections are a Spring `Page`), the SPA
treats all 21 resources uniformly: one axios client, one set of types, one error normaliser. The
single exception is `/api/invoices`, which returns a purpose-built `InvoiceResponse` because an
invoice is an aggregate (its items plus server-derived totals) — see
[section 8](#8-api-at-a-glance).

Why the indirection (`fields` map instead of one DTO per resource): adding a column means touching
the entity, the mapper and the spec — not 21 response classes and 21 frontend interfaces. Related
records are projected as `{ id, label }` references so a dropdown can be filled without a second
request.

## 4. Tech stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Language (backend) | **Java 25** | `pom.xml` → `java.version` |
| Framework | **Spring Boot 4.1.0** (`spring-boot-starter-webmvc`) | MVC, not WebFlux |
| Persistence | Spring Data JPA + Hibernate, `ddl-auto=validate` | Schema is never generated by Hibernate |
| Database | **MariaDB** via `mariadb-java-client` | `jdbc:mariadb://localhost:3306/school_management_system` |
| Migrations | **Flyway** (`spring-boot-starter-flyway`, `flyway-mysql`) | `V1__initial_schema.sql` and successors |
| Validation | `spring-boot-starter-validation` | Bean validation → `400` field maps |
| Passwords | `spring-security-crypto` | BCrypt; write-only in requests, never in a response |
| Security | `spring-boot-starter-security` | Session cookie + CSRF double-submit (`security/`); one filter chain, no `formLogin` |
| API docs | `springdoc-openapi-starter-webmvc-ui` 3.0.2 | `/swagger-ui.html`, `/v3/api-docs` |
| Boilerplate | Lombok | Entities get getters/setters from it |
| Build | Maven (wrapper 3.3.4 → Maven 3.9.16) | `./mvnw` / `mvnw.cmd` |
| Tests | JUnit 5 via `spring-boot-starter-webmvc-test`, **H2** in `MODE=MariaDB` | No external database needed |
| UI framework | **React 19** + **TypeScript 6** (strict) | `frontend/` |
| Build (UI) | **Vite 8** + `@vitejs/plugin-react`, `@tailwindcss/vite` | Dev server proxies `/api` → `:8080` |
| Routing | **TanStack Router 1.x** (file-based, generated route tree) | `src/routes/` |
| Server state | **TanStack Query 5** | Query keys in `src/api/query-keys.ts` |
| HTTP client | **axios** | One instance in `src/api/client.ts` |
| Forms | **react-hook-form 7** + **zod 4** | `@hookform/resolvers/zod` |
| Components | **shadcn/ui** on Radix, `lucide-react`, `sonner`, `recharts` | `src/components/ui/**` is generated |
| Styling | **Tailwind CSS 4** | Entry `src/styles/index.css` |
| UI tests | **Vitest 4** in browser mode (`@vitest/browser-playwright`, Chromium) | `npm run test` |
| Quality gates | ESLint, Prettier, **knip**, `tsc -b` | See [section 11](#11-testing-and-quality-gates) |

## 5. Repository layout

```
school-management-system/
├── pom.xml                        Spring Boot 4.1 build (Java 25, Lombok, springdoc, Flyway, H2 test)
├── mvnw, mvnw.cmd, .mvn/          Maven wrapper (Maven 3.9.16)
├── src/main/java/com/schoolmanagementsystem/
│   ├── controller/                21 controllers + BaseCrudController + QueryParameters + Specifications
│   ├── service/                   per-resource services + BaseCrudService + DomainSupport + InvoiceTotals
│   ├── dto/                       *Request records, EntityMapper, ResourceResponse, Reference, Audit,
│   │                              InvoiceResponse, InvoiceItemResponse
│   ├── entity/                    22 JPA entities, all extending BaseEntity (createdAt, updatedAt, active)
│   ├── repository/                Spring Data repositories (ActiveRepository filters active = true)
│   ├── enums/                     StatusEnum, EnrollmentStatus, InvoiceStatus, PaymentStatus,
│   │                              CurrencyEnum, ResultStatus
│   ├── exception/                 ApiExceptionHandler + NotFound / BusinessValidation / Conflict
│   └── config/                    PasswordConfig (BCrypt)
├── src/main/resources/
│   ├── application.properties     MariaDB datasource, ddl-auto=validate, Flyway enabled
│   └── db/migration/              V1__initial_schema.sql (frozen — add V2, V3, …)
├── src/test/java/                 BackendWorkflowTests + application context test
├── src/test/resources/            H2 test datasource (MODE=MariaDB)
├── frontend/                      React 19 + TypeScript + Vite SPA (see frontend/README.md)
│   └── src/
│       ├── api/                   axios client, types, query keys, one module per resource (+ auth.ts)
│       ├── features/              <module>/ page + dialogs + zod schema; dashboard/ = launcher + group dashboards; auth/ = sign-in + account menu
│       ├── routes/                TanStack file routes: (auth)/sign-in, _launcher/ (/), _authenticated/<group>/…
│       ├── components/            ui/ (generated shadcn), layout/ (+ the nav registry), data-table/
│       ├── hooks/, lib/, context/, styles/, test-utils/
│       └── main.tsx, routeTree.gen.ts
├── specs/                         the written contract (API, fields, backend, schema, frontend, tests)
└── AGENTS.md                      orientation map for AI agents and new contributors
```

Two companion documents matter more than the tree: [`AGENTS.md`](AGENTS.md) (how to work here) and
[`specs/README.md`](specs/README.md) (where each fact lives).

## 6. Getting started

### 6.1 Prerequisites

| Requirement | Version | Notes |
| --- | --- | --- |
| JDK | **25** | Non-negotiable: `pom.xml` sets `java.version=25` |
| Maven | 3.9+ | Or use the bundled wrapper (`./mvnw`, `mvnw.cmd`) |
| MariaDB | 11 or 12 | Listening on `localhost:3306`; database `school_management_system` (auto-created by the JDBC URL) |
| Node.js | 20.19+ / 22.12+ | What Vite 8 needs; no `engines` field is declared, so npm will not warn you |
| Chromium (Playwright) | latest | Only for UI tests: `npm run test:browser:install` |

### 6.2 Database

The datasource URL contains `createDatabaseIfNotExist=true`, so the schema is created on first
connect. For a predictable collation, create it explicitly:

```sql
CREATE DATABASE IF NOT EXISTS school_management_system
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then start the backend and Flyway applies `V1__initial_schema.sql`, creating all 22 tables and the
`flyway_schema_history` table.

### 6.3 Backend

```bash
# No database required — H2 + Flyway replay every migration
mvn -B test

# Needs MariaDB. `mvn spring-boot:run` starts the local `dev` profile, which seeds the super
# administrator superadmin / Superadmin@123 (src/main/resources/application-dev.properties); the
# four roles are always seeded and an admin is created only while none exists yet.
mvn spring-boot:run

# A packaged jar carries no profile, so there the first admin comes from the environment:
# export APP_BOOTSTRAP_ADMIN_USERNAME=admin
# export APP_BOOTSTRAP_ADMIN_PASSWORD='choose-something-long'
```

| URL | What |
| --- | --- |
| `http://localhost:8080/api/students` | the REST API (`/api/**`) |
| `http://localhost:8080/swagger-ui.html` | interactive OpenAPI UI |
| `http://localhost:8080/v3/api-docs` | OpenAPI JSON |

There is no `spring-boot-devtools`: a running process keeps the classes it was started with. After a
backend change — including a new controller — restart `mvn spring-boot:run` before the `:5173` proxy
sees it. The usual symptom of a stale process is a `500` (or a missing route) for code that exists in
the source.

### 6.4 Frontend

```bash
cd frontend
npm ci
npm run dev        # http://localhost:5173, proxies /api → http://localhost:8080
```

Vite fails fast if the backend is not running only when a screen actually calls the API; the app
shell still renders. Start the backend first.

Open http://localhost:5173: with no session you land on `/sign-in`, and signing in with the `dev`
seed (`superadmin` / `Superadmin@123`) returns you to the URL you asked for. `/` is the group
launcher once the session exists.

### 6.5 Smoke test

Every `/api/**` call except `/api/auth/login` and `/api/auth/csrf` needs the session cookie, so log in
first — through the SPA, or with curl:

```bash
# 1) ask for a CSRF token — writes the XSRF-TOKEN cookie into cookies.txt
curl -c cookies.txt "http://localhost:8080/api/auth/csrf"

# 2) log in: paste the XSRF-TOKEN value from cookies.txt into the header
curl -b cookies.txt -c cookies.txt \
     -H "Content-Type: application/json" \
     -H "X-XSRF-TOKEN: <the XSRF-TOKEN value>" \
     -d '{"username":"superadmin","password":"Superadmin@123"}' \
     "http://localhost:8080/api/auth/login"
# → 200 {"id":1,"username":"superadmin","role":"ADMIN"}

# 3) every later call just carries the session cookie
curl -b cookies.txt "http://localhost:8080/api/students?page=0&size=2&sort=surname,asc"
```

```json
{
  "content": [
    {
      "id": 1,
      "resource": "student",
      "fields": {
        "firstName": "Tariro",
        "surname": "Moyo",
        "email": "tariro.moyo@example.com",
        "studentNumber": "ST-0001",
        "address": "12 Samora Machel Ave",
        "phoneNumber": "+263771234567",
        "user": { "id": 3, "label": "tmoyo" },
        "school": { "id": 1, "label": "Main Campus" }
      },
      "audit": { "createdAt": "2026-02-01T08:12:33.442", "updatedAt": "2026-02-01T08:12:33.442", "active": true }
    }
  ],
  "totalElements": 1,
  "totalPages": 1,
  "size": 2,
  "number": 0,
  "first": true,
  "last": true,
  "empty": false
}
```

On Windows PowerShell, `curl` is an alias for `Invoke-WebRequest`; use `curl.exe` if you want the
flags above. With an empty database the response is an empty `content` array.

## 7. Configuration

`src/main/resources/application.properties` is the runtime configuration; `application-dev.properties`
is the only profile override, and it is local-development only (`mvn spring-boot:run` activates it):

| Property | Value | Why |
| --- | --- | --- |
| `spring.datasource.url` | `jdbc:mariadb://localhost:3306/school_management_system?createDatabaseIfNotExist=true` | Creates the schema on first connect |
| `spring.datasource.username` / `.password` | `root` / *(empty)* | Local development defaults — override per environment |
| `spring.jpa.hibernate.ddl-auto` | `validate` | Hibernate **checks** the schema; Flyway **owns** it. Never set this back to `update`/`create` |
| `spring.jpa.open-in-view` | `false` | No lazy loading in the view layer; services fetch what the mapper needs |
| `spring.jpa.show-sql` / `spring.jpa.properties.hibernate.format_sql` | `true` / `true` | Readable SQL while developing |
| `spring.flyway.enabled` | `true` | Migrations run at startup |
| `server.servlet.session.timeout` | `30m` | Sliding session lifetime |
| `server.servlet.session.cookie.name` | `SCHOOLSESSION` | The session cookie; `HttpOnly`, `SameSite=Lax` |
| `server.servlet.session.cookie.secure` | `${SESSION_COOKIE_SECURE:false}` | Set `SESSION_COOKIE_SECURE=true` over HTTPS |
| `app.security.bootstrap-admin-username` / `-password` | `${APP_BOOTSTRAP_ADMIN_USERNAME:}` / `${APP_BOOTSTRAP_ADMIN_PASSWORD:}` | Optional first administrator; never put a real password in this file. The `dev` profile fills both (`superadmin` / `Superadmin@123`) |
| `dev` profile: the two properties above | `${APP_BOOTSTRAP_ADMIN_USERNAME:superadmin}` / `${APP_BOOTSTRAP_ADMIN_PASSWORD:Superadmin@123}` | Local convenience only. It seeds an admin while none exists — never activate `dev` on a server |

`src/test/resources/application.properties` swaps the datasource for in-memory H2
(`jdbc:h2:mem:school_management_test;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE`) and
keeps `ddl-auto=validate` + Flyway, so `mvn test` replays the real migrations and proves the
entities still match the schema — no external database required.

If Flyway reports `Found non-empty schema(s) ... but no schema history table`, the database was
created outside Flyway (typically by an older `ddl-auto=update`). The reset and baseline procedures
are in [`specs/21-database-and-migrations.md`](specs/21-database-and-migrations.md).

Environment-specific credentials do not belong in this file once you deploy: override
`spring.datasource.*` with environment variables or a profile.

## 8. API at a glance

The contract in one page. Exhaustive per-field detail is in
[`specs/10-api-contract.md`](specs/10-api-contract.md) and
[`specs/11-resource-fields.md`](specs/11-resource-fields.md); generated schemas are at
`/v3/api-docs`.

### 8.1 The envelope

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

- `id` is the database id and never repeats inside `fields`; `resource` is the singular type name.
- Related records appear as references `{ "id": number, "label": string }`. A few relations are bare
  numbers (`attendanceSessionId`, `classCourseId`, `invoiceId`) and are documented as such.
- Collections are a Spring `Page`: `content`, `totalElements`, `totalPages`, `size`, `number`,
  `first`, `last`, `empty`.
- **Exception:** `/api/invoices` returns `InvoiceResponse` —
  `{ id, invoiceNumber, school, student, term, currency, totalAmount, amountPaid, balance, status, items[], audit }`
  — because an invoice is an aggregate with server-derived totals.

### 8.2 Verbs

| Action | Request | Success |
| --- | --- | --- |
| List | `GET /api/<resource>?page&size&sort&<filters>` | `200` + page |
| Read | `GET /api/<resource>/{id}` | `200`, or `404` |
| Create | `POST /api/<resource>` with a `*Request` body | `201` + created record |
| Update | `PUT /api/<resource>/{id}` with the same `*Request` (**full replacement**) | `200` + updated record |
| Delete | `DELETE /api/<resource>/{id}` | `204`, empty body — **soft delete** |
| Invoice items | `GET /api/invoices/{invoiceId}/items` | `200` + `invoiceItem` collection |

There is no `PATCH`; send the whole record on update.

### 8.3 List parameters

| Param | Default | Behaviour |
| --- | --- | --- |
| `page` | `0` | Negative values clamp to `0` |
| `size` | `20` | Clamped to `1..100`; the UI offers 10/20/50/100 |
| `sort` | `id,asc` | `field[,asc\|desc]`; the field must be in that resource's allow-list, else `400` |
| `schoolId`, `studentId`, `termId`, `classCourseId`, `attendanceSessionId`, `invoiceId`, `academicYearId`, `schoolClassId`, `classAcademicYearId`, `courseId`, `lecturerId` | — | Applied only where the resource declares them — see the table below |
| `status` | — | Enum name (case-insensitive), or `true`/`false` on `attendance-records` |

Undeclared filters are accepted and **ignored** (they come from the shared base signature), so never
rely on a filter that is not in the table.

### 8.4 Resources, filters and sort allow-lists

Sortable fields always include `id`, `createdAt` and `updatedAt` in addition to the ones listed.

| Resource | Declared filters | Sortable |
| --- | --- | --- |
| `/api/schools` | — | `name`, `status` |
| `/api/roles` | — | `name` |
| `/api/users` | — | `username` |
| `/api/academic-years` | `schoolId` | `name`, `startDate`, `endDate` |
| `/api/terms` | `schoolId`, `academicYearId`, `termId` | `name`, `termNumber`, `startDate`, `endDate` |
| `/api/programmes` | — | `code`, `name`, `durationYears` |
| `/api/courses` | — | `code`, `name` |
| `/api/school-classes` | `schoolId` | `name` |
| `/api/class-academic-years` | `schoolId`, `schoolClassId`, `academicYearId` | `studyYear` |
| `/api/lecturers` | `schoolId` | `firstName`, `lastName`, `email` |
| `/api/students` | `schoolId`, `studentId` | `firstName`, `surname`, `email`, `studentNumber` |
| `/api/student-enrollments` | `schoolId`, `studentId`, `classAcademicYearId`, `status` | `enrollmentDate`, `status` |
| `/api/class-courses` | `schoolId`, `classCourseId`, `classAcademicYearId`, `courseId`, `lecturerId` | `course.name`, `lecturer.lastName`, `classAcademicYear.studyYear` |
| `/api/attendance-sessions` | `schoolId`, `termId`, `classCourseId` | `sessionDate` |
| `/api/attendance-records` | `schoolId`, `studentId`, `attendanceSessionId`, `status` (`true`/`false`) | `status` |
| `/api/coursework-results` | `schoolId`, `studentId`, `termId`, `classCourseId`, `status` | `mark`, `maxMark`, `status` |
| `/api/annual-exam-results` | `schoolId`, `studentId`, `classCourseId`, `status` | `mark`, `maxMark`, `status` |
| `/api/fee-types` | — | `code`, `name` |
| `/api/fee-structures` | `schoolId` | `amount`, `currency` |
| `/api/invoices` | `schoolId`, `studentId`, `termId`, `status` | `invoiceNumber`, `totalAmount`, `amountPaid`, `balance`, `status` |
| `/api/payments` | `schoolId`, `invoiceId`, `status` | `receiptNumber`, `amount`, `status` |

### 8.5 Errors

Every handled failure returns the same body (`ApiExceptionHandler.ApiError`):

```json
{ "timestamp": "2026-02-03T10:00:00.123", "status": 409, "error": "Conflict",
  "message": "Student is already enrolled in this class year", "path": "/api/student-enrollments" }
```

| Status | Cause | `message` |
| --- | --- | --- |
| `400` | Domain validation, type mismatch, bad enum value, unsupported sort | string |
| `400` | Bean validation on the request body | object of `field → message` |
| `400` | Unreadable request body (malformed JSON) | `"Malformed or unreadable request body"` |
| `404` | Missing **or soft-deleted** id | string, e.g. `"Student not found: 5"` |
| `404` | Unknown path | Spring's detail, e.g. `"No static resource api/no-such-resource."` |
| `405` | Method not supported on that path | Spring's detail |
| `409` | Duplicate/conflicting data (`ConflictException`) | string |
| `409` | A database constraint won a race (`DataIntegrityViolationException`) | `"The operation conflicts with existing data"` |
| `500` | Anything else (the catch-all in `ApiExceptionHandler`) | `"Unexpected server error"`, stack trace logged server-side |
| `401` | No session, or a session ended by a soft delete / password reset / role change | `"Authentication required"` |
| `403` | Signed in but not `ADMIN` (any write, `/api/users/**`, `/api/roles/**`) | `"You do not have permission to perform this action"` |
| `403` | Missing or stale `X-XSRF-TOKEN` header on a write | `"You do not have permission to perform this action"` |

`401`/`403` come from the filter chain (`security/ApiErrorWriter`), not from the exception handler, but
they use the same shape as everything else. **Every** failure uses this shape: framework errors
(unknown path, unsupported method) keep their own status and detail, and anything unexpected becomes
a logged `500` that never leaks its cause to the client.

### 8.6 Enums

Wire values are the exact Java names (parsed case-insensitively on input).

| Enum | Values | Used by |
| --- | --- | --- |
| `StatusEnum` | `ACTIVE`, `INACTIVE` | school status |
| `EnrollmentStatus` | `ENROLLED`, `COMPLETED`, `WITHDRAWN` | student enrollments |
| `InvoiceStatus` | `UNPAID`, `PARTIALLY_PAID`, `PAID` | invoices (server-derived) |
| `PaymentStatus` | `PENDING`, `COMPLETED`, `FAILED` | payments (client-supplied) |
| `CurrencyEnum` | `USD`, `ZWG`, `ZAR` | fee structures, invoices, payments |
| `ResultStatus` | `PASS`, `FAIL` | coursework and annual exam results (server-derived) |

### 8.7 Dates, money and casing

- Dates are `yyyy-MM-dd` (`LocalDate`); timestamps are ISO-8601 local date-time with fractional
  seconds (`2026-02-01T08:12:33.442`) and no offset.
- Amounts and marks are `DECIMAL(38,2)` / `BigDecimal` on the server — do money arithmetic there,
  not in JavaScript floats.
- Response names are exactly the camelCase names documented in
  [`specs/11-resource-fields.md`](specs/11-resource-fields.md); there is no renaming layer.

### 8.8 Authentication and CSRF

Session cookie, not a token: `POST /api/auth/login` sets `SCHOOLSESSION` (`HttpOnly`, `SameSite=Lax`,
30 minutes) and `GET /api/auth/me` tells the SPA who it is. Where a user is returned it looks like
`{ "id": 1, "username": "admin", "role": "ADMIN" }` — not the envelope.

| Endpoint | Body | Success |
| --- | --- | --- |
| `POST /api/auth/login` | `{ "username", "password" }` | `200` + the user above (session id rotated) · `401` `"Invalid username or password"` |
| `GET /api/auth/me` | — | `200` + the user above · `401` |
| `POST /api/auth/logout` | — | `204`, session invalidated |
| `GET /api/auth/csrf` | — | `204` and writes the `XSRF-TOKEN` cookie |

- **Who may call what**: `/api/auth/login`, `/api/auth/csrf`, `/v3/api-docs/**`, `/swagger-ui/**` and
  `/error` are public. Everything else needs a session — `/api/auth/me` and `POST /api/auth/logout`
  included, for every role. `POST`/`PUT`/`DELETE` on the resource paths and every verb on
  `/api/users/**` + `/api/roles/**` need `ADMIN`. Row-level scoping is not built yet.
- **CSRF**: every unsafe method must echo the non-`HttpOnly` `XSRF-TOKEN` cookie in the
  `X-XSRF-TOKEN` header (`axios` does this automatically with `withCredentials`). `GET /api/auth/csrf`
  exists so the SPA can obtain the cookie before its first write — including the login itself.
- **Sessions end early** when the account changes: a soft delete, a password reset
  (`POST /api/users/{id}/password`) or a role change expires every live session of that user, and the
  next request answers `401`.
- **Passwords** are write-only (`UserRequest.password`, `PasswordResetRequest.password`), BCrypt-hashed
  server-side, never returned. The default profile creates the first admin only from
  `APP_BOOTSTRAP_ADMIN_USERNAME` / `APP_BOOTSTRAP_ADMIN_PASSWORD`; without them the app starts with
  roles but no accounts. `mvn spring-boot:run` activates the local `dev` profile, which seeds
  `superadmin` / `Superadmin@123` — that account exists for this machine only and never ships in a jar.

## 9. Domain model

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

Rules worth knowing before you touch data:

| Rule | Behaviour |
| --- | --- |
| Soft delete | `DELETE` sets `active = false` and returns `204`; nothing is physically removed, every read filters `active = true`, and a deleted id answers `404` |
| School scoping | Child rows store or derive a `school`; linking records across schools fails with `400 … belongs to another school` |
| Normalisation | Text is trimmed, codes upper-cased, emails lower-cased on the way in |
| Invoice totals | `totalAmount` = sum of active items, `amountPaid` = sum of `COMPLETED` payments, `balance = total − paid`, `status` = `UNPAID` / `PARTIALLY_PAID` / `PAID` — all computed by the server |
| Money safety | An invoice total may not drop below completed payments, and its currency is frozen once a completed payment exists; invoice/payment updates take a row lock (invoices locked in ascending id order) |
| Document numbers | Invoice numbers default to `INV-XXXXXXXX`, payment receipts to `RCT-XXXXXXXX` when left blank |
| Uniqueness | Duplicate codes, usernames, receipt numbers, enrolments, results and attendance records answer `409` instead of overwriting |
| Calendar | Term dates must sit inside the academic year, an attendance session inside its term, an enrolment date inside the academic year, and `studyYear` within the programme's `durationYears` |
| Marks | `0 ≤ mark ≤ maxMark` and `maxMark > 0`, else `400` |
| Passwords | `password` is write-only, minimum 8 characters, BCrypt-hashed on the server and never returned |

The exhaustive list, including which service enforces each rule, is in
[`specs/00-domain-and-scope.md`](specs/00-domain-and-scope.md).

## 10. Data and migrations

- **Flyway owns the schema.** `V1__initial_schema.sql` creates all 22 tables, their unique
  constraints, foreign keys and enum columns — and is **frozen**: editing an applied migration
  breaks every existing database with a checksum mismatch.
- Every change is a new numbered file in `src/main/resources/db/migration/`
  (`V2__add_transport_route.sql`, `V3__…`). Hibernate runs with `validate`, so an entity without a
  matching table or column fails at startup instead of silently drifting.
- Conventions: `snake_case` tables and columns, `id BIGINT AUTO_INCREMENT` primary keys,
  `created_at` / `updated_at` as `TIMESTAMP(6)`, `active TINYINT(1)` for the soft-delete flag, money
  and marks as `DECIMAL(38,2)`, and MariaDB `ENUM` columns whose values match the Java enums exactly.
- New `NOT NULL` columns need a default or a backfill inside the same migration; do not split a
  backfill into a later file, because the application may boot between the two.
- Recovery (baseline, checksum mismatch, local reset) is documented in
  [`specs/21-database-and-migrations.md`](specs/21-database-and-migrations.md); the step-by-step for
  a new column is [`specs/playbooks/change-schema.md`](specs/playbooks/change-schema.md).
- Quick check that the entities still match the schema without touching MariaDB:

  ```bash
  mvn -B test        # H2 + Flyway + ddl-auto=validate
  ```

## 11. Testing and quality gates

A change is done when the gates for **both** sides it touches pass and the matching spec is updated.

### 11.1 Backend

| Item | Detail |
| --- | --- |
| Suite | `BackendWorkflowTests` (workflow scenarios), `SecurityWorkflowTests` (login, `/me`, CSRF cookie/header, role gate, sign-out for every role, session revocation), `SchoolManagementSystemApplicationTests` (context load) and `ApiExceptionHandlerTests` — 27 tests today |
| Command | `mvn -B test` |
| Database | In-memory H2 in `MODE=MariaDB`, migrations replayed by Flyway, `ddl-auto=validate`, no external DB |
| Style | `@SpringBootTest` workflow tests over real HTTP paths; assert status codes plus the `fields`/`audit` envelope, not internal classes |

A backend change must keep `mvn -B test` green (it also proves the schema still validates), extend a
workflow test for any new rule/endpoint/field (happy path **and** the `400`/`404`/`409` it
introduces), and never weaken the test configuration to make a test pass.

### 11.2 Frontend

| Gate | Command | Fails when |
| --- | --- | --- |
| Types + build | `npm run build` | any TS error, unused local or parameter |
| Lint | `npm run lint` | `console.*`, non-type import of a type, duplicate import, hook misuse |
| Format | `npm run format:check` | Prettier drift (quotes, semicolons, import order, class order) |
| Tests | `npm run test` | any Vitest browser test fails (`--browser.headless`, real Chromium) |
| Dead code | `npm run knip` | an unused file, export or dependency |

Test files sit next to the code as `*.test.ts(x)`; the first UI test run may need
`npm run test:browser:install`. Existing examples: `src/api/client.test.ts` (error normalisation),
`src/hooks/use-table-url-state.test.ts`, `src/lib/*.test.ts`, `src/components/*.test.tsx`.
`src/routes/**` is excluded from coverage, so keep logic out of route files.

`npm run format` fixes formatting for you; do not silence lint rules with `eslint-disable`
(the route-file `react-refresh` case is the single documented exception).

### 11.3 Pre-flight

```bash
mvn -B test
cd frontend
npm run lint
npm run format:check
npm run test
npm run build
npm run knip
```

Then `git status`: the specs you changed are staged, no `dist/`, `target/` or `node_modules/` sneaks
in. Before calling a change finished, grep your diff for the four drift points — sort allow-lists,
`fields` keys, `*Request` payloads, enum values.

## 12. Roadmap and known limitations

| Area | Today | Intended |
| --- | --- | --- |
| Authentication | Session-cookie login/`me`/logout/CSRF with `ADMIN` gates on every write (`security/`, [§8.8](#88-authentication-and-csrf)), `/sign-in` in the SPA, a guard on every screen and a role-aware shell (`visibleNavGroups`, `useCanWrite`, `<AdminOnly>`) | Row-level scoping per actor (`ROADMAP` T1) — until then the actor model is coarse: any session reads every resource |
| Frontend modules | `/academics/*` (schools, programmes, courses + offerings, academic years + terms, classes + class years), `/people/*` (`/people/students`, `/people/lecturers`, `/people/enrollments`, `/people/attendance` + records, `/people/results` + annual exams), `/finance/*` (`/finance/fees` + structures, `/finance/invoices`, `/finance/payments`) and `/system/users-and-roles` + roles are real screens behind their group sidebars | Every sidebar entry is a real screen; only `/system/help-center` still renders the template page |
| Dashboard | `/` is a group launcher; each group dashboard counts real rows through `countResource` and every card drills into its list | Aggregates for enrolments, attendance and outstanding balances (`ROADMAP` T2) |
| Invoice response | `/api/invoices` returns `InvoiceResponse`, everything else the envelope — settled in `ROADMAP` D3: the frontend models the flat shape explicitly | Unchanged unless an items projection is ever needed |
| Restore / bulk / cursor paging | Not implemented | Restore soft-deleted rows, bulk import, cursor pagination |
| Reporting | Results exist as data only | Transcripts, statements of account, receipt and invoice PDFs |
| Race behaviour | Concurrent duplicates are caught by DB constraints and surface as `409 "The operation conflicts with existing data"` | Friendlier, resource-specific messages |
| Notifications, file uploads, multi-tenancy | Out of scope for now | — |

Known harmless startup log noise: Flyway warns that MariaDB 12.x is newer than the version it was
verified against, and MariaDB logs `Unknown system variable 'WSREP_ON'`. Neither affects behaviour.

## 13. Documentation

| File | Read it for |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Fast orientation: commands, hard rules, where each fact lives |
| [`CHANGELOG.md`](CHANGELOG.md) | When each change landed, grouped per unreleased/released version |
| [`ROADMAP.md`](ROADMAP.md) | Phase-by-phase plan: what is done, what is next, open decisions |
| [`specs/README.md`](specs/README.md) | How the spec set is organised ("one fact, one home") |
| [`specs/00-domain-and-scope.md`](specs/00-domain-and-scope.md) | Glossary, entity graph, enforced business rules, module status |
| [`specs/10-api-contract.md`](specs/10-api-contract.md) | Envelope, verbs, paging/filter/sort matrix, errors, enums |
| [`specs/11-resource-fields.md`](specs/11-resource-fields.md) | Exact `fields` keys and request payloads per resource |
| [`specs/20-backend-architecture.md`](specs/20-backend-architecture.md) | Layers, base classes, how to add a resource |
| [`specs/21-database-and-migrations.md`](specs/21-database-and-migrations.md) | Schema conventions, Flyway policy, recovery |
| [`specs/30-frontend-architecture.md`](specs/30-frontend-architecture.md) | Folders, routing, URL state, forms, lint traps |
| [`specs/31-frontend-backend-sync.md`](specs/31-frontend-backend-sync.md) | "I changed one side — what do I touch on the other?" |
| [`specs/40-testing-and-quality.md`](specs/40-testing-and-quality.md) | Gates and what a change must test |
| [`specs/playbooks/`](specs/playbooks) | Recipes: add a backend resource, add a frontend module, change the schema |
| [`frontend/README.md`](frontend/README.md) | Frontend-specific development notes |

Interactive API documentation is generated at runtime: `http://localhost:8080/swagger-ui.html`
(JSON at `/v3/api-docs`).

Reading order if you are new: this file → `AGENTS.md` → `specs/README.md` → the one or two specs
that cover the part you are about to touch.

## 14. Contributing

Six rules matter most; the long form is in [`specs/40-testing-and-quality.md`](specs/40-testing-and-quality.md)
and [`AGENTS.md`](AGENTS.md).

1. **Schema changes go through Flyway** — add a new `V<n>__*.sql`, never edit an applied migration,
   keep `ddl-auto=validate`.
2. **Keep the envelope** — `{ id, resource, fields, audit }`, with related records as
   `{ id, label }` references; `/api/invoices` is the only sanctioned exception.
3. **Deletes are soft** — set `active = false`, return `204`, and filter `active = true` on reads.
4. **Sort and filter are allow-lists** — adding one means updating the controller **and** the route's
   `sort` regex (see [`specs/31-frontend-backend-sync.md`](specs/31-frontend-backend-sync.md)).
5. **Move code and spec together** — the matching `specs/*.md` table changes in the same commit, and
   its `Last verified` date is bumped.
6. **Record the change** — one line under `[Unreleased]` in [`CHANGELOG.md`](CHANGELOG.md), grouped,
   ending with the commit's short SHA.

Branch and commit as you like, but keep the tree runnable: `mvn -B test` for the backend and the
five npm gates for the frontend, both green before you push. New to the codebase? The recipes in
[`specs/playbooks/`](specs/playbooks) walk through exactly what to touch.

## 15. Credits and licence

- The frontend began from the **shadcn-admin** template (MIT, © 2024 Sat Naing); its licence text is
  kept verbatim in [`frontend/LICENSE`](frontend/LICENSE). Components under
  `frontend/src/components/ui/` are generated shadcn/ui code — do not hand-edit them. The template's
  own `CHANGELOG.md` was removed so it cannot be mistaken for this project's history, and its
  `frontend/.github/` community files were rewritten for this repo (contributing guide, PR and issue
  templates) or dropped (its `FUNDING.yml` sponsor links and its Discussions link). Only the CI
  workflow is still the template's shape; it now runs this repo's five gates.
- Backend and frontend source written for this project: **no licence has been declared yet.** Add a
  `LICENSE` file at the repository root before distributing or open-sourcing it.

