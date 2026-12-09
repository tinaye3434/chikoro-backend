# 40 — Testing and quality gates

Last verified: 2026-12-09

A change is done when the gates for **both** sides it touches pass, and the specs are updated.

## Backend

| Item | Detail |
| --- | --- |
| Suite | `src/test/java/com/schoolmanagementsystem/BackendWorkflowTests.java` (workflow scenarios), `SecurityWorkflowTests.java` (the session/CSRF/role contract of `10-api-contract.md` §7), `BootstrapAdminWorkflowTests.java` (the `dev` profile seed), `SchoolManagementSystemApplicationTests.java` (context load) and `exception/ApiExceptionHandlerTests.java` (`MockMvc` standalone, catch-all advice). 29 tests today. |
| Command | `mvn -B test` |
| Database | In-memory H2 in `MODE=MariaDB`, migrations replayed by Flyway, `ddl-auto=validate`, `open-in-view=false`. No external DB required. |
| Style | `@SpringBootTest` + `MockMvc`-style workflow tests against real HTTP paths; assert status codes and the `fields`/`audit` envelope, not internal classes. `SecurityWorkflowTests` also signs in for real (`POST /api/auth/login` → `MockHttpSession`) and asserts **at most one** `XSRF-TOKEN` `Set-Cookie` on `GET /api/auth/csrf`, sent through the real chain (`MockMvcBuilders.webAppContextSetup(webContext).addFilters(springSecurityFilterChain)`). |

`security` notes for test authors: unsafe requests need `.with(csrf())`, a signed-in caller is
`.with(user("x").roles("ADMIN"))` unless the test really logs in, and `spring-security-test` swaps
the chain's CSRF repository for a test double, so the auto-configured `MockMvc` sees **no**
`XSRF-TOKEN` cookie at all — assert *at most one* header (a duplicate is the bug worth catching) or
check a running server, and never assert cookie *values*.
`user(…)` bypasses `AuthController#login`, so it proves the *rule*, not the *session*: a test that
cares about the session (id rotation, the password-free principal, `SessionRegistry` revocation) must
go through `POST /api/auth/login` and keep the returned `MockHttpSession`.

`BootstrapAdminWorkflowTests` proves the `dev` seed without weakening anything: `@ActiveProfiles("dev")`
plus `@SpringBootTest(properties = "spring.datasource.url=…")` gives it its own in-memory database (the
seed is skipped as soon as *any* active admin exists, so it must not share the default one), the
credentials are read from the profile rather than hard-coded, and the assertion is a real
`POST /api/auth/login`.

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
implemented module (`students`, `schools`, `programmes`, `courses`, `academic-years`, `terms`,
`classes`, `class-academic-years`, `lecturers`, `class-courses`, `enrollments`, `attendance-sessions`,
`attendance-records`, `coursework-results`, `annual-exam-results`, `fee-types`, `fee-structures`,
`invoices`, `payments`), `src/lib/*.test.ts` (`list-search`, `dates`, `money`), `src/features/results/schema.test.ts` (the
shared mark fields, status labels and `formatMark`), `src/features/invoices/schema.test.ts` (the
line-item schema, the non-empty `items` rule, the status labels and `invoiceTotal()`) and
`src/features/payments/schema.test.ts` (the payment schema, the blank-receipt rule and
`PAYMENT_STATUS_LABELS`; `payments/search.test.ts` also proves the drill-down helper
`invoicePaymentsSearch()` round-trips through `parsePaymentSearch`),
`src/features/roles/schema.test.ts` (the one `RoleEnum` list: `roleSchema` accepts every
`ROLE_NAMES` value and rejects an unknown name, `ROLE_LABELS` words exactly those names),
`src/features/auth/search.test.ts` (the sign-in `redirect` parser: in-app paths kept, absolute and
protocol-relative URLs dropped), `src/components/*.test.tsx`, and
`src/components/layout/data/sidebar-data.test.ts` (nav registry: unique ids and URLs, every URL
inside its group prefix).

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
