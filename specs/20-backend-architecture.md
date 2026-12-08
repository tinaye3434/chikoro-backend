# 20 — Backend architecture

Last verified: 2026-12-08

Spring Boot 4.1, Java 25, Spring Data JPA, Lombok, springdoc. Root package
`com.schoolmanagementsystem`.

## Package map

| Package | Contains | Rule |
| --- | --- | --- |
| `config` | `PasswordConfig` (BCrypt `PasswordEncoder` bean) | Only cross-cutting beans |
| `security` | `SecurityConfig` (the one filter chain), `AppUserDetailsService`, `CurrentUser`, `SpaCsrfTokenRequestHandler`, `ApiErrorWriter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`, `SessionRevoker`, `RevokedSessionFilter`, `RolesBootstrap` | The only place that knows about sessions, roles and CSRF; no resource logic |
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
 │   ├─ AuthorizationFilter       → 401 anonymous / 403 non-admin write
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
- `CurrentUser` is the principal: a `Serializable` record carrying `id`, `username`, `role`, with the
  authority `ROLE_<RoleEnum>`. It implements `UserDetails`, so it also holds the BCrypt hash *while the
  password is being checked*; `AuthController#login` stores `principal.withoutPassword()` in the
  session, so the hash never reaches the session (or the container's session serialisation) and never
  appears in a response — `SecurityWorkflowTests` asserts both. Being stored in the session, it must
  never hold lazy JPA state.
- Roles come from `RoleEnum`; `RoleService` rejects any other name, so an authority can never be
  spelled wrong in the database.
- `ApiErrorWriter` renders `401`/`403` in the `ApiError` body inside the filter chain, where
  `@RestControllerAdvice` cannot reach.
- Bootstrapping (`RolesBootstrap`) seeds the four roles always and the first admin only from
  `APP_BOOTSTRAP_ADMIN_USERNAME`/`APP_BOOTSTRAP_ADMIN_PASSWORD`. Never add a default password.
- A new endpoint needs no extra annotation: put the path in `SecurityConfig`'s matchers only if it
  must be public or admin-only beyond the default (writes admin, reads any session).

## Base types

| Type | File | Gives you |
| --- | --- | --- |
| `BaseEntity` | `entity/BaseEntity.java` | `createdAt`/`updatedAt` via `AuditingEntityListener`, `active` (default `true`), Lombok getters/setters |
| `ActiveRepository<T>` | `repository/ActiveRepository.java` | `JpaRepository` + `JpaSpecificationExecutor` + `findByIdAndActiveTrue`, `findAllByActiveTrue` |
| `BaseCrudService<E, O>` | `service/BaseCrudService.java` | `get` (404 when inactive), `list` (always `active = true`), `delete` (soft), `requireActive(id)`, abstract `toResponse(E)` |
| `BaseCrudController<E, Q, O>` | `controller/BaseCrudController.java` | `POST 201`, `GET`, `GET/{id}`, `PUT`, `DELETE 204`, page/size/sort parsing and clamping, the 7 shared filters, `parseEnum`/`parseBoolean` helpers |
| `QueryParameters` | `controller/QueryParameters.java` | Package-private record of the 7 filter values |
| `Specifications` | `controller/Specifications.java` | `equal("path.with.dots", value)` (null-safe) and `all(...)` (AND, drops nulls) |
| `DomainSupport` | `service/DomainSupport.java` | `require`, `list`, `delete`, `ordered`, `sameSchool`, `normalizedText/Code/Email` |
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
  `BusinessValidationException` (`400`).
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
- Use the `record` types for DTOs; JSend-style wrappers, manual JSON building or extra mapping
  layers are not used anywhere in this codebase.

## Adding or changing a resource

Follow `playbooks/add-backend-resource.md`. Do not invent parallel abstractions (no
`AbstractBaseControllerV2`, no MapStruct, no generic "filter object" beyond `QueryParameters`).
