# 20 — Backend architecture

Last verified: 2026-12-18

Spring Boot 4.1, Java 25, Spring Data JPA, Lombok, springdoc. Root package
`com.schoolmanagementsystem`.

## Package map

| Package | Contains | Rule |
| --- | --- | --- |
| `config` | `PasswordConfig` (BCrypt `PasswordEncoder` bean) | Only cross-cutting beans |
| `security` | `SecurityConfig` (the one filter chain), `AppUserDetailsService`, `CurrentUser`, `CurrentUsers`, `SessionCampus`, `SpaCsrfTokenRequestHandler`, `ApiErrorWriter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`, `SessionRevoker`, `RevokedSessionFilter`, `RolesBootstrap` | The only place that knows about sessions, roles and CSRF; no resource logic |
| `controller` | One `*Controller` per resource, `BaseCrudController`, `QueryParameters`, package-private `Specifications` | No business logic, no `@Transactional` |
| `service` | One `*Service` per resource, `BaseCrudService`, `DomainSupport`, `ResultSupport`, `InvoiceTotals` | All rules live here |
| `repository` | One `*Repository` per entity, all extending `ActiveRepository` | Derived queries + locks only, no business logic |
| `entity` | 22 JPA entities, all extending `BaseEntity` | Shape must match the Flyway schema |
| `dto` | `*Request` records (`LoginRequest`, `PasswordResetRequest`, …), `ResourceResponse`/`Reference`/`Audit`, `InvoiceResponse`, `AuthUserResponse`, `EntityMapper` | Records only, no behaviour |
| `enums` | The six enums listed in `10-api-contract.md` | Wire values are Java names |
| `exception` | `NotFoundException`, `BusinessValidationException`, `ConflictException`, `ApiExceptionHandler`. Exception types are thrown from the service layer (plus the sort/filter parsing in `BaseCrudController`); controllers never build error responses themselves. |

## Request flow

```
HTTP
 ├─ security filter chain (SecurityConfig)
 │   ├─ RevokedSessionFilter      → 401 if SessionRevoker expired this session
 │   ├─ CsrfFilter                → 403 without X-XSRF-TOKEN on POST/PUT/DELETE
 │   ├─ AuthorizationFilter       → 401 anonymous / 403 the wrong office for this resource
 │   └─ *Controller (extends BaseCrudController<E, Request, Output>)
 │       ├─ create/update → *Service.create/update       → rules + persistence
 │       ├─ list         → specification(QueryParameters) → BaseCrudService.list (adds active=true)
 │       ├─ get/delete   → BaseCrudService.get/delete
 │       └─ *Service.toResponse(entity) → EntityMapper.map(...) (or EntityMapper.invoice(...))
```

## Security

- One `SecurityFilterChain` bean, no `formLogin`/`httpBasic`/`logout` filter: `AuthController` does
  login and logout by hand so the browser always gets JSON. It applies the same
  `SessionAuthenticationStrategy` (session-id rotation + `SessionRegistry`) and saves the
  `SecurityContext` with `HttpSessionSecurityContextRepository` — keep those three steps together if
  you touch login.
- `CurrentUser` is the principal: a `Serializable` record carrying `id`, `username`, `role` and the
  flattened scope of the login — `zoneId`/`zoneName`, `schoolId`/`schoolName`, the `studentId`/
  `staffId` of the person row and the `classRepOf` classes it represents (id = class id, label
  `Class - Academic year`, D24) — with the authority
  `ROLE_<RoleEnum>`. It implements `UserDetails`, so it also holds the BCrypt hash *while the password
  is being checked*; `AuthController#login` stores `principal.withoutPassword()` in the session, so the
  hash never reaches the session (or the container's session serialisation) and never appears in a
  response — `SecurityWorkflowTests` asserts both. Being stored in the session, it must never hold lazy
  JPA state, which is why `AppUserDetailsService` join-fetches role, zone and school and copies ids and
  labels out (`UserRepository#findByUsernameIgnoreCase`).
- Roles come from `RoleEnum`; `RoleService` rejects any other name, so an authority can never be
  spelled wrong in the database. A role also carries its `office` (`SYSTEM`/`NATIONAL`/`ZONAL`/`SCHOOL`),
  its `permissions()` list (what `/api/auth/me` hands the SPA), the `provisionableRoles()` derived from
  `canProvision(...)` — the delegated provisioning rule `UserService` enforces — and `isStudentLike()`,
  because `CLASS_REP` keeps a student's screens plus the register (D17).
- `ApiErrorWriter` renders `401`/`403` in the `ApiError` body inside the filter chain, where
  `@RestControllerAdvice` cannot reach. `ForbiddenException` covers the one refusal that only the
  service can decide: an office provisioning a role above itself (`403` via `ApiExceptionHandler`).
- Bootstrapping (`RolesBootstrap`, `@Order(1)`) seeds the seven roles always, retires a role row the enum
  no longer knows, and creates the first `SUPER_ADMIN` only from
  `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD` (it promotes that username if it already
  exists under another role, and leaves its password alone). The `dev`
  profile adds `DevSeedRunner` (`@Order(2)`), one login per role. Never add a default password to the
  default profile.
- A new endpoint usually needs no security annotation: give it the right column of the writer matrix —
  the constants of `enums/WriteArea.java` (`ZONES`, `ROLES`, `USERS`, `CATALOGUE`, `SCHOOLS`,
  `ZONE_SCHOOLS`, `SCHOOL_DATA`, `ATTENDANCE_SESSIONS`, `ATTENDANCE_RECORDS`, `RESULTS`, `IMPORTS`) — by
  adding its matcher to the matching `hasAnyRole(writers(WriteArea.X))` block in `SecurityConfig`. The
  writers of a column are read from `RoleEnum.mayWrite(area)`, so no role is named in the chain and the
  super administrator sits in every column without a rule of its own; a column nobody writes fails
  `RolePermissionTests`, and a path that is in none of them is **refused**, not allowed — reads stay
  open to any session. The two attendance columns name the person beside the office on purpose (D17), so
  a resource can have more than one writer as long as each one's `mayWrite` says so. One column is
  narrower than the prefix it lives under: `ZONE_SCHOOLS` matches only `PUT /api/zones/*/schools/*` (the
  body-less command of D21), so its rule is placed **before** the `/api/zones/**` catalogue blocks —
  Spring Security takes the first match, and the catalogue writers would refuse the zonal office.
- `CurrentUsers` is how a service sees who is writing (`CurrentUsers.role()`, `principal()`); the
  filter chain has already guaranteed that a real request has a session.
- `SessionCampus` is the one rule every school-office write reads its campus through (D19, T1c):
  `own()` is the session's school (empty for an office above a school and for a session-less call),
  `resolve(requested, refusal)` yields the session's own campus and answers `403` for another one, and
  `requireOwn(currentId, refusal)` refuses a row that already sits in another campus. `StudentService`,
  `StaffService`, `SchoolClassService`, `UserService.applyScope` and `ImportService` call it, and
  `InvoiceBillingService.campus` delegates to it, so the resources cannot drift apart. Add a new
  school-level writer by calling it too — not by re-reading `CurrentUsers`.
- `UserService.createPersonAccount(firstName, lastName, RoleEnum, schoolId)` is the one way a record
  provisions a sign-in account for itself (D22, `StudentService` and `StaffService`): the username comes
  from `personUsername` (first initial + surname, lower-cased, letters and digits only, `2`, `3`, …
  on collision), the password is the `INITIAL_PERSON_PASSWORD` constant (`password@123`) and the role
  is named by the caller — `STUDENT` for a student, `LECTURER` for every `StaffType`. It runs inside
  the caller's transaction **after** `SessionCampus` resolved the campus, so a `400`/`403` refused
  profile leaves no account behind, and it calls `create(...)` like any other account so the BCrypt
  hash, the username rule and `applyScope` are the same. `StudentService`/`StaffService` keep an
  explicit `userId` and an edit's existing account (`user(...)`), so no second account is provisioned.

## Base types

| Type | File | Gives you |
| --- | --- | --- |
| `BaseEntity` | `entity/BaseEntity.java` | `createdAt`/`updatedAt` via `AuditingEntityListener`, `active` (default `true`), Lombok getters/setters |
| `ActiveRepository<T>` | `repository/ActiveRepository.java` | `JpaRepository` + `JpaSpecificationExecutor` + `findByIdAndActiveTrue`, `findAllByActiveTrue` |
| `BaseCrudService<E, O>` | `service/BaseCrudService.java` | `get` (404 when inactive), `list` (always `active = true`), `delete` (soft), `requireActive(id)`, abstract `toResponse(E)` |
| `BaseCrudController<E, Q, O>` | `controller/BaseCrudController.java` | `POST 201`, `GET`, `GET/{id}`, `PUT`, `DELETE 204`, page/size/sort parsing and clamping, the shared filters, `parseEnum`/`parseBoolean` helpers |
| `QueryParameters` | `controller/QueryParameters.java` | Package-private record of the shared filter values |
| `Specifications` | `controller/Specifications.java` | `equal("path.with.dots", value)` (null-safe) and `all(...)` (AND, drops nulls) |
| `DomainSupport` | `service/DomainSupport.java` | `require`, `list`, `delete`, `ordered`, `sameSchool`, `statusOrDefault` (an omitted `status` is `ACTIVE` on create, unchanged on update), `normalizedText/Code/Email` |
| `ResultSupport`, `InvoiceTotals` | `service/` | Mark validation; invoice totals/status derivation |
| `EntityMapper` | `dto/EntityMapper.java` | `map(entity)` → `ResourceResponse`, `invoice(invoice)` → `InvoiceResponse`, `ref`, `audit` |
| `ApiExceptionHandler` | `exception/ApiExceptionHandler.java` | Maps exceptions to the error body in `10-api-contract.md`; a catch-all keeps that body for framework errors (`404`/`405`/`415`, …) and reports anything unexpected as a logged `500` |

## What a new controller must override

| Member | Required? | Notes |
| --- | --- | --- |
| constructor passing the service to `super(service)` | yes | — |
| `createResource`, `updateResource` | yes | Delegate to the service; both get the validated body |
| `toResponse` (on the service) | yes | `EntityMapper.map(entity)` unless the resource needs a custom DTO |
| `specification(QueryParameters)` | only if filters are needed | Build a private `record Filter(...)`, then `Specifications.all(equal(...), ...)` |
| `sortableFields()` | yes in practice | Call `sortableFields("a", "b")` — the base always allows `id`, `createdAt`, `updatedAt`. If you skip it, only those three are sortable |

## Conventions

- Entities are populated from `*Request` inside the service, never in the controller; related
  entities are resolved with `DomainSupport.require(repository, id, "Label")` so a missing/soft-deleted
  parent produces `404 "Label not found: <id>"`.
- Cross-entity consistency uses `DomainSupport.sameSchool(...)` / `ordered(...)`, both throwing
  `BusinessValidationException` (`400`). `sameSchool` is only meaningful for a row that carries a
  `schoolId`: the national reference data — zones, academic years and terms, programmes, courses, fee
  types and fee structures (decision D13) — has none, so a service that links to it keeps just the
  `require(...)` lookup and, where it matters, the date ordering.
- Duplicates are detected with `existsBy…`/`findBy…` and thrown as `ConflictException` (`409`);
  let `DataIntegrityViolationException` be the fallback, never the primary check.
- Anything that reads-then-writes across rows takes a pessimistic lock: annotate the repository
  finder with `@Lock(LockModeType.PESSIMISTIC_WRITE)` and name it `find…ForUpdate`
  (see `InvoiceRepository.findByIdForUpdate`). Lock multiple rows in **ascending id** order.
- Write methods are `@Transactional`; read methods are `@Transactional(readOnly = true)` (inherited
  from `BaseCrudService`). `spring.jpa.open-in-view=false`, so lazy relations must be loaded inside
  the service.
- `EntityMapper.map` must cover every entity: an unmapped entity throws
  `IllegalArgumentException("Unsupported entity: …")`, which surfaces as a `400`.
- Three controllers do not extend `BaseCrudController`, all on purpose: `AuthController` (a session is
  not a resource, `10-api-contract.md` §7), `ImportController` (`GET`/`POST /api/imports`, §8) and
  `ZoneSchoolController` (`PUT /api/zones/{zoneId}/schools/{schoolId}`, the body-less mapping command of
  D21, §2). All are plain `@RestController`s with no security annotations — `SecurityConfig` still gates
  them.
- Bulk import is a service, not a controller concern: `ImportService` holds one `ImportTarget` per
  importable resource (column list → `*Request` → the CRUD service, in the resource's own transaction)
  so a new importable resource adds a target and no endpoint. It reuses the CRUD services, which is why
  an imported row passes exactly the validation a typed one does.
- `InvoiceBillingService` (D19, `10-api-contract.md` §9) is the same shape for one resource: it resolves a
  roster from the enrollments of a term's academic year, resolves the price list **once** before the first
  row, then runs every student through `InvoiceService.create` in its own `REQUIRES_NEW`
  `TransactionTemplate` (the `ImportService` idiom) after `StudentRepository.findByIdForUpdate()`, and
  answers a report instead of a record. `InvoiceController#bulk` is one extra `@PostMapping("/bulk")` on
  the existing CRUD controller, so no security rule was needed.
- Use the `record` types for DTOs; JSend-style wrappers, manual JSON building or extra mapping
  layers are not used anywhere in this codebase.

## Adding or changing a resource

Follow `playbooks/add-backend-resource.md`. Do not invent parallel abstractions (no
`AbstractBaseControllerV2`, no MapStruct, no generic "filter object" beyond `QueryParameters`).
