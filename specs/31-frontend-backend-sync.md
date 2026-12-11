# 31 — Frontend ⇄ backend sync

Last verified: 2026-12-09

The two halves of this repo are only coupled through `/api`. Nothing is generated from the OpenAPI
document, so every contract change is a manual, two-sided edit. This file is the checklist; the
reference tables stay in `10-api-contract.md` and `11-resource-fields.md`.

## Invariants

| Invariant | Backend half | Frontend half |
| --- | --- | --- |
| Sort allow-list | `*Controller.sortableFields(...)` | `<MODULE>_SORT_FIELDS` in `features/<module>/search.ts` + the `columns.tsx` ids (sortable columns only) |
| Field catalog | `EntityMapper.map(...)` | `XFields` in `src/api/<resource>.ts` + `fields.*` reads in the feature |
| Request payload | `dto/*Request.java` | `XInput` in `src/api/<resource>.ts` + zod schema in `features/<module>/schema.ts` |
| Enum values | `enums/*.java` (+ MariaDB `ENUM(...)` column) | one `as const` array (+ the union derived from it) in `src/api/` — its own file when shared, the resource module otherwise — plus `z.enum(...)` and a `Record<X, string>` label map in the feature |
| Error contract | `ApiExceptionHandler` | `normalizeApiError` consumers (`toast`, form `fieldErrors`, form root error) |
| Cross-resource write | `<Parent>Service` recalculates the parent row (`PaymentService` → invoice totals/status) | `alsoInvalidate: [['<parent>']]` on the mutation, and the bare id named through `list<Parent>Options()` |

`/api/invoices` is the single exception to the field catalog: `InvoiceResponse` has no `fields`, so
`api/invoices.ts` declares `Invoice` by hand and its columns read top-level keys (decision D3 in
`ROADMAP.md`). A nested collection in a payload (`items`) is a form edited with `useFieldArray` — see
`specs/30` §Nested collections.

`/api/auth/**` is the other body outside the resource tables: `AuthUserResponse`
(`{id, username, role}`) is mirrored by `AuthUser` in `api/auth.ts`, and its `401` is the only failure
the SPA treats as a *state* (`fetchCurrentUser` → `null`, the guard redirects) rather than a message —
see `specs/30` §Authentication in the SPA.

`/api/imports/**` is the third: `ImportCatalog` / `ImportReport` describe an operation, not a row, so
`api/imports.ts` mirrors them independently of any resource module (`specs/10` §8). The catalog carries
the columns, so the SPA never keeps its own copy of them.

`POST /api/invoices/bulk` is the fourth: `BulkInvoiceReport` describes what a billing run did to a whole
roster (`specs/10` §9), so the types live in `api/invoices.ts` beside the flat `Invoice` and are rendered
by `features/invoice-billing/`, which is a screen over an operation rather than over a collection.

A relational field is written as a **bare id** and read back as a `Reference`
(`SchoolRequest.zoneId` → `fields.zone`, `StudentRequest.schoolId` → `fields.school`). The `Select` that
offers it reads a shared option loader from `api/lookups.ts` (`listZoneOptions()`), and its query key
sits under the parent resource's prefix (`queryKeys.zoneOptions` → `['zones', 'options']`) so a write on
the parent refreshes every list that names it.

## A. Add a field to an existing resource

1. `src/main/resources/db/migration/V2__….sql` — only if it is a new column (see `21`).
2. `entity/X.java` — field + mapping.
3. `dto/XRequest.java` — add it if it is writable, with validation annotations.
4. `dto/EntityMapper.java` — add it to the `fields(...)` call (or the `Reference` if relational).
5. `service/XService.java` — normalise/validate it if it is a code, email, date or foreign key.
6. `src/test/java/.../BackendWorkflowTests.java` — assert it round-trips.
7. Specs: `11-resource-fields.md` (response row **and** request row).
8. If the resource is importable, add the column to its `ImportService` target (`text`/`email`/
   `number`/`letter`/`password`/`choice`, required flag included) and to `specs/10` §8's column table.
   `GET /api/imports` is what the screen renders, so no frontend change follows — the template, the
   summary and the mapping all read the catalog.
9. `frontend/src/api/<resource>.ts` — `XFields` (and `XInput`).
10. `frontend/src/features/<module>/schema.ts`, the form dialog's `defaultValues`, the table column
    and/or details dialog.

## B. Make a field sortable

1. `*Controller.sortableFields()` — add the field name (must be an entity property path the JPA
   query can order by, i.e. a real column). A dotted path is allowed and sorts on the related row:
   `sortableFields("course.name", "lecturer.lastName", "classAcademicYear.studyYear")`.
2. Specs: the matrix in `10-api-contract.md`.
3. `features/<module>/search.ts` — add it to `<MODULE>_SORT_FIELDS` (the `normalizeSort` allow-list).
4. `features/<module>/columns.tsx` — make the column sortable (id = field name, header via
   `DataTableColumnHeader`); leave `enableSorting: false` off it.

If you skip step 3 the UI silently falls back to the default sort; if you skip step 1 the UI gets a
`400 Unsupported sort field` as soon as the user clicks the header.

## C. Add a list filter

The thirteen filter params (`schoolId`, `studentId`, `termId`, `classCourseId`,
`attendanceSessionId`, `invoiceId`, `academicYearId`, `schoolClassId`, `classAcademicYearId`,
`courseId`, `lecturerId`, `staffType`, `status`) are declared once in `BaseCrudController.list(...)`. So:

1. Reuse an existing param if it fits — only override `specification(QueryParameters)` in the
   controller plus its private `record Filter(...)` and `Specifications.equal(...)` calls.
2. A brand-new param name means editing `QueryParameters` **and** the `@RequestParam`s in
   `BaseCrudController`, which changes the signature for every resource (harmless: unused filters
   are ignored). Then update the params table in `10-api-contract.md`.
3. Specs: the filter/sort matrix in `10-api-contract.md`.
4. Frontend: add it to `features/<module>/search.ts` (`parsePositiveInt`/`parseOptionalEnum`) and to
   the API params type, then wire a toolbar faceted filter or `Select` that writes it through
   `onSearchChange`. **Reset `page` to 0 whenever a filter changes.**
5. Add `SomeResourceListParams` coverage in `src/api/<resource>.test.ts` if you add one.

## D. Add or change an enum value

1. `enums/X.java`.
2. If the column is a MariaDB `ENUM(...)`, add a migration that `ALTER TABLE`s it — otherwise the
   insert fails at the DB level while Hibernate stays happy.
3. Specs: the enum table in `10-api-contract.md`.
4. Frontend: nothing is generated, so every copy is a manual edit — but there is only ever **one
   list** per enum. Declare an `as const` array and derive the union from it
   (`export type X = (typeof X_VALUES)[number]`); never restate the literals.
   - **Where it lives.** An enum only one resource carries stays in that resource's
     `src/api/<resource>.ts` (`SCHOOL_STATUSES` in `schools.ts`, `ENROLLMENT_STATUSES` in
     `student-enrollments.ts`); an enum two or more features share gets its own `src/api/<enum>.ts`
     (`currency.ts`, `invoice-status.ts`, `payment-status.ts`, `result-status.ts`). `RoleEnum` is the
     one list with consumers outside a CRUD table: `ROLE_NAMES`, `RoleName`, `ROLE_LABELS`,
    `OFFICE_ROLES`, `OFFICE_LABELS` and the `Permission` union all live
     in `api/auth.ts`, and `features/roles/schema.ts` imports the array from there.
   - **Then, in this order:** the label map (`Record<X, string>` in `features/<module>/schema.ts`, so
     TypeScript fails on a value without wording), every `z.enum(X_VALUES)` in the module's form
     schemas, and the `STATUS_VARIANTS`-style badge map next to the column that renders it.
   - **Filters.** `search.ts` hands the same array to `parseOptionalEnum`, so a URL value the backend
     no longer accepts is dropped rather than sent as a `400`.
   - **Tests.** Extend the module's `schema.test.ts` wording assertion (or add one) when a label map
     changes; the filter round-trip is already covered by the module's `search.test.ts`.
5. A filter or sort key names the **column**, not the values, so a new value alone changes nothing in
   §B/§C — revisit those only if the enum field itself becomes filterable or sortable.

## E. Change a status code or error shape

1. Throw the right exception (`NotFoundException` 404 / `BusinessValidationException` 400 /
   `ConflictException` 409) or extend `ApiExceptionHandler`.
2. Specs: the error table in `10-api-contract.md`.
3. Frontend: check every `normalizeApiError` consumer; if a new status needs different UI
   (e.g. 409 → inline conflict hint), handle `error.status` explicitly.

## F. Add a whole resource

Backend: `playbooks/add-backend-resource.md`. Frontend: `playbooks/add-frontend-module.md`.
Both, in that order, then `specs/00-domain-and-scope.md` status matrix + `11-resource-fields.md`.
A resource that should also accept a spreadsheet gets an `ImportService` target and a `specs/10` §8
column row (see §A step 8), and a screen that is not a paged list follows `specs/30` §Bulk import. An
**operation** over a resource (import, billing run) instead of a new resource follows the same rule: one
`POST` answering a report, its own DTO in `specs/10`, a screen that is not a table, and no second write
path — the rows go through the resource's own service.

## G. Cross-link two resources

When one screen rows into another (`/finance/invoices` → `/finance/payments`):

1. `features/<target>/search.ts` — export a helper that returns the **whole** target search (the
   module's defaults plus the id), e.g. `invoicePaymentsSearch(invoiceId)`. A typed `Link` must name
   every required param, so the defaults cannot live in the source. Unit-test that the helper survives
   the target's own parser.
2. The source row's action renders `<Link to='/<group>/<target>' search={helper(id)}>` — never a
   hand-built URL string.
3. If the row carries a **bare id**, name it through an option loader in the *parent's* api module
   (`listInvoiceOptions()` in `api/invoices.ts`), whose key sits under the parent prefix so the target
   write refreshes it.
4. If the target's write changes what the source lists, pass `alsoInvalidate: [['<parent>']]` to
   `useSaveMutation`/`useDeleteMutation` — no `invalidateQueries` in a component.
5. Specs: `30` §Drill-down links between modules; a `CHANGELOG.md` line.

## Never do this

- Call `axios`/`fetch` outside `src/api/` (or inline a URL in a component).
- Re-declare response types in a component; import them from `src/api/<resource>.ts`.
- Add a `useQuery` without a key in `src/api/query-keys.ts`.
- Keep table state in `useState` and duplicate it in the URL.
- Hand-build a cross-module URL string, or call `invalidateQueries` in a component for a write that
  recalculates another resource — use the target's `search.ts` helper and `alsoInvalidate` (§G).
- Restate an enum's literals — a second `['A', 'B']`, a `'NATIONAL_ADMIN' | 'LECTURER' | …` union — instead of
  deriving them from the one `as const` array in `src/api/` (§D).
