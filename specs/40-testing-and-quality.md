# 40 — Testing and quality gates

Last verified: 2026-12-21

A change is done when the gates for **both** sides it touches pass, and the specs are updated.

## Backend

| Item | Detail |
| --- | --- |
| Suite | `src/test/java/com/schoolmanagementsystem/BackendWorkflowTests.java` (workflow scenarios, including a school's zone round-trip: bare `zoneId` in, `Reference` out, an omitted id keeps the stored zone, and an omitted `status` defaulting to `ACTIVE` on create but keeping the stored one on update; and the zone-to-school mapping of D21: `PUT /api/zones/{zoneId}/schools/{schoolId}` is idempotent, moves a school, is a `404` for an unknown or soft-deleted zone or school, and `?zoneId=` on `/api/schools` lists one zone; plus the staff half of D20: a `staffType` facet, an unknown type is a `400`, and only a `LECTURER` row may be assigned to a class course; plus the study year on the enrolment of D23 and the class-academic-year drop of D24: two students of one class at different levels, a level past the programme duration is one `400`, an academic year outside the class duration is one `400`, a second enrolment of one student in one academic year is one `409`, a second offering of one course in one class is one `409`, the list filters by `schoolClassId`/`academicYearId`, and the list sorts by `studyYear`), `SecurityWorkflowTests.java` (the session/CSRF/role contract and every column of the writer matrix in `10-api-contract.md` §7, proved with an empty body: `400` for an allowed role, `403` for a refused one, plus the super administrator's whole top row; the zone-to-school mapping, which has no body, is proved with `404` for its three writers and `403` for the rest), `RolePermissionTests.java` (the `WriteArea` ↔ `RoleEnum` invariants the chain is built from: every column has a writer, the super administrator fills all of them, `permissions()` matches `mayWrite`), `ImportWorkflowTests.java` (the bulk import of §8: dry run writes nothing, a commit keeps the good rows, references resolve by name, and a staff row is a `LECTURER` with a lecturer account), `BulkBillingWorkflowTests.java` (the billing run of §9: a dry run writes nothing, a commit bills the roster at the price-list amount, a withdrawn student stays off it, `studentIds` narrow and report the ids they exclude, a re-run is `SKIPPED` so nothing is billed twice, `onExisting: FAIL` refuses the same collision, a missing price is one batch `400`, 501 students is a `400`, the campus comes from the session of a school office — it bills its own without naming it, another campus is a `403`, an id of another campus is a `FAILED` row, a selector that names no campus for an unscoped office is a `400`, a named class that is unknown is a `404` and one of another campus or outside the term's academic year is a `400` (D24) — and the school-office/CSRF matrix), `SchoolScopeWorkflowTests.java` (the campus from the session for every school-office write of D19: a real school-office login posts and edits a student, a staff member and a school class without `schoolId` and lands on its own campus, another campus is a `403` and a row of another campus is refused, an office above a school that names none is a `400`, `/api/users` provisioning is pinned to the office's campus, and an import row naming a foreign school is one `FAILED` row while a kept row's account carries the row's school; and the account a person record provisions for itself, D22: `jsmith` derived from the names with a `2` suffix on collision, the stored hash matching `password@123`, the password never echoed, the profile's campus on the account, and a `403`/`400` refused write leaving no account), `BootstrapAdminWorkflowTests.java` (the `dev` profile seed, one login per role — all seven), `SchoolManagementSystemApplicationTests.java` (context load) and `exception/ApiExceptionHandlerTests.java` (`MockMvc` standalone, catch-all advice) and `MigrationMergeTests.java` (a scratch H2 database migrated to `V2`, seeded with per-school calendars/prices, then migrated to the latest version to prove the merge rule and that `class_academic_years.study_year` is gone) and `MigrationStudyYearTests.java` (a scratch H2 database migrated to `V5`, seeded with one class across three academic years and four enrolments, then migrated to `V6` to prove the backfill of `student_enrollments.study_year`, the dropped default and the `CHECK (study_year >= 1)`) and `MigrationDropClassYearsTests.java` (a scratch H2 database migrated to `V6`, seeded with a class across two years, a duplicate and a soft-deleted enrolment and a duplicate offering with attendance and results, then migrated to `V7` to prove the backfill of `school_class_id`/`academic_year_id`, the two collapse rules, the dropped table and columns and the new unique keys). 85 tests today. |
| Command | `mvn -B test` |
| Database | In-memory H2 in `MODE=MariaDB`, migrations replayed by Flyway, `ddl-auto=validate`, `open-in-view=false`. No external DB required. |
| Style | `@SpringBootTest` + `MockMvc`-style workflow tests against real HTTP paths; assert status codes and the `fields`/`audit` envelope, not internal classes. `SecurityWorkflowTests` and `SchoolScopeWorkflowTests` also sign in for real (`POST /api/auth/login` → `MockHttpSession`) and assert **at most one** `XSRF-TOKEN` `Set-Cookie` on `GET /api/auth/csrf`, sent through the real chain (`MockMvcBuilders.webAppContextSetup(webContext).addFilters(springSecurityFilterChain)`). |

`security` notes for test authors: unsafe requests need `.with(csrf())`, a signed-in caller is
`.with(user("x").roles("NATIONAL_ADMIN"))` — or every administrator role at once,
`.roles("SUPER_ADMIN", "NATIONAL_ADMIN", "ZONAL_ADMIN", "SCHOOL_ADMIN")`, when the test is about an
endpoint and not
about the writer matrix — unless the test really logs in, and `spring-security-test` swaps
the chain's CSRF repository for a test double, so the auto-configured `MockMvc` sees **no**
`XSRF-TOKEN` cookie at all — assert *at most one* header (a duplicate is the bug worth catching) or
check a running server, and never assert cookie *values*.
`user(…)` bypasses `AuthController#login`, so it proves the *rule*, not the *session*: a test that
cares about the session (id rotation, the password-free principal, `SessionRegistry` revocation) must
go through `POST /api/auth/login` and keep the returned `MockHttpSession`.

`BootstrapAdminWorkflowTests` proves the `dev` seed without weakening anything: `@ActiveProfiles("dev")`
plus `@SpringBootTest(properties = "spring.datasource.url=…")` gives it its own in-memory database (the
super-administrator seed is skipped as soon as *any* active super administrator exists, so it must not
share the default one), the credentials are read from the profile rather than hard-coded, and the
assertions are real `POST /api/auth/login` calls — one per role, checking `$.role`, `$.office`, the
`zone`/`school` scope (none for the system and national accounts) and the permissions each one carries
(the national `zones:write` + `catalogue:write` + `zone-schools:write`, the zonal `schools:write` +
`zone-schools:write`, the lecturer's three write areas, the representative's
register, the student's none). A second run of `RolesBootstrap` and `DevSeedRunner` must add no account.

`SecurityWorkflowTests` is the writer matrix: every writer column of `SecurityConfig` is tried with an
empty body by each role — the allowed one reaches bean validation (`400`), a refused one is `403` — and
the super administrator is tried against *every* column (`400` everywhere, and `404` for the body-less
zone-to-school command), plus the delegated
provisioning rules of `UserService` (`SCHOOL_ADMIN` may create a lecturer, not a national
administrator). `RolePermissionTests` is the cheap half above it: it reads `enums/WriteArea.java` and
`RoleEnum` only, so a column that lost its writer fails without a request being made.

Every backend change must:

1. keep `mvn -B test` green (it also proves the schema still validates),
2. add or extend a workflow test when you add a rule, an endpoint or a field — happy path plus the
   failure you introduced (400/404/409),
3. not weaken the test configuration (`ddl-auto`, Flyway) to make a test pass.

If a test fails with `Unresolved compilation problem` or an assertion that contradicts the code you
just wrote, run `mvn -B clean test`: an IDE language server (VS Code's Red Hat Java extension writes
straight into `target/`) can leave a stale or half-compiled class that surefire then runs.

## Frontend

| Gate | Command | Fails when |
| --- | --- | --- |
| Types + build | `npm run build` | any TS error, unused local, unused parameter |
| Lint | `npm run lint` | `console.*`, non-type import of a type, duplicate import, hook misuse |
| Format | `npm run format:check` | Prettier drift (semicolons, quotes, import order, class order) |
| Tests | `npm run test` | any Vitest browser test fails (`--browser.headless`, Chromium) |
| Dead code | `npm run knip` | an unused file/export/dependency |

Test files live next to the code as `*.test.ts(x)` and run in real Chromium
(`@vitest/browser-playwright`); first run may need `npm run test:browser:install`.
`.github/workflows/ci.yml` runs the same five gates on Node 22, so a gate that is red locally is a
red build.
Coverage is collected only from what the tests import and excludes `components/ui`, `assets`,
`tanstack-table.d.ts`, `routeTree.gen.ts`, `test-utils` and `routes/**`. Existing examples:
`src/api/client.test.ts` (error normalisation), `src/hooks/use-table-url-state.test.ts`,
`src/hooks/use-server-sort.test.ts`, `src/lib/list-search.test.ts`, one `search.test.ts` per
implemented module (`students`, `staff`, `schools`, `zones`, `programmes`, `courses`, `academic-years`, `terms`,
`classes`, `class-courses`, `enrollments`, `attendance-sessions`,
`attendance-records`, `coursework-results`, `annual-exam-results`, `fee-types`, `fee-structures`,
`invoices`, `payments`), `src/lib/*.test.ts` (`list-search`, `dates`, `money`), `src/features/results/schema.test.ts` (the
shared mark fields, status labels and `formatMark`), `src/features/invoices/schema.test.ts` (the
line-item schema, the non-empty `items` rule, the status labels and `invoiceTotal()`) and
`src/features/payments/schema.test.ts` (the payment schema, the blank-receipt rule and
`PAYMENT_STATUS_LABELS`; `payments/search.test.ts` also proves the drill-down helper
`invoicePaymentsSearch()` round-trips through `parsePaymentSearch`), `src/features/zones/school-assignment.test.ts`
(the school picker of the zones dialog, D21: the schools already in the zone are dropped, an unscoped
school is offered to every zone, and the label names the zone the school currently belongs to),
`src/features/roles/schema.test.ts` (the one `RoleEnum` list: `roleSchema` accepts every
`ROLE_NAMES` value and rejects an unknown name, `ROLE_LABELS` words exactly those names),
`src/features/auth/search.test.ts` (the sign-in `redirect` parser: in-app paths kept, absolute and
protocol-relative URLs dropped), `src/components/*.test.tsx`, and
`src/components/layout/data/sidebar-data.test.ts` (nav registry: unique ids, URLs and section
titles, every URL inside its group prefix, what each role sees — the school office's narrowed set
pinned exactly — and that no role is left with an empty
sidebar) and `src/features/imports/csv.test.ts` (the bulk-import codec: RFC 4180
parsing, header mapping and row numbers, the template, the report and the CSV round-trip). The form
dialogs are covered too: `src/features/students/student-form-dialog.test.tsx` and
`src/features/staff/staff-form-dialog.test.tsx` (D22: no account picker and no `userId` field, create
shows `PERSON_INITIAL_PASSWORD`, edit shows the existing "Signs in as …" and no password hint; the
campus rule: a school office sees its own campus and no school picker) and
`src/features/users/user-form-dialog.test.tsx` (the write-only password and the role's office).

Every frontend change must:

1. add a `*.test.ts(x)` for new pure logic (parsers, normalisers, hooks) — that is what the current
   suite covers, and what the config rewards,
2. keep the existing suite green without `--update`-style shortcuts,
3. not add `eslint-disable` comments (the route-file `react-refresh` one is the only exception),
4. not grow `knip`'s ignore list to hide a genuinely unused export.

`src/routes/**` is excluded from coverage, so **do not** put logic in a route file — a
`validateSearch` parser belongs in `features/<module>/search.ts` (built from `src/lib/list-search.ts`)
so it can be tested.

## Spec hygiene

- A behaviour change updates the matching table in `specs/` in the same edit, and bumps
  `Last verified`.
- A behaviour change gets one line under `[Unreleased]` in `../CHANGELOG.md`, grouped, ending with
  the commit's short SHA. Never edit a dated section that already shipped.
- Cross-check the two halves after any contract change using `31-frontend-backend-sync.md`.
- Before claiming a task finished, grep your own diff for the four drift points: sort allow-lists,
  `fields` keys, `*Request` payloads, enum values.

## Quick pre-flight checklist

```
mvn -B test
cd frontend
npm run lint
npm run format:check
npm run test
npm run build
npm run knip
```

Then: `git status` — new specs and `CHANGELOG.md` present, no stray build output, no
`node_modules`/`dist` staged.
