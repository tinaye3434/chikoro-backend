# 30 — Frontend architecture

Last verified: 2026-12-26

`frontend/` is a React 19 + TypeScript SPA. It is a shadcn/ui admin template with seventeen real
feature modules under `src/features/` — `zones`, `schools`, `programmes`, `courses`, `class-courses`,
`academic-years`, `terms`, `classes`, `students`, `staff`,
`enrollments`, `attendance-sessions`, `attendance-records`, `coursework-results`,
`annual-exam-results`, `fee-types` and `fee-structures` — all on the shared table stack.
`features/students/` is the richer reference
(faceted filter + option lists); `/people/staff` is the reference for a **discriminator** — one table
for lecturers and the rest of the campus, a required `type` select in the dialog and a `Type` facet in
the toolbar, with `listStaffOptions()` narrowing the offering form to `staffType=LECTURER` — and
`/academics/schools` and `/academics/programmes` are the plain ones (no
filters) — schools carries exactly one relational field, its zone, so its dialog is the reference for a
`Select` fed by a shared option loader (`listZoneOptions()`) while the table stays unfiltered.
`/academics/zones` is the simplest of all: one national table, no relational field and no facet, with
`alsoInvalidate: [['schools']]` on its writes because a school row shows its zone; its *Schools in this
zone* dialog is the reference for a command outside the CRUD save (D21).
`/academics/academic-years` and `/finance/fees/structures` are the
*de-specified* ones: the calendar and the price list are national (decision D13), so they have no school
column and no filter at all. Assume the template parts are "vendor code you may delete but not restyle by
hand".

## Stack

| Concern | Choice |
| --- | --- |
| Build | Vite 8 (`vite.config.ts`), `@vitejs/plugin-react`, `@tailwindcss/vite` |
| Language | TypeScript ~6.0, `strict`, `noUnusedLocals`, `noUnusedParameters` |
| Routing | TanStack Router 1.x, **file-based**, auto code splitting; `src/routeTree.gen.ts` is generated |
| Server state | TanStack Query 5 (no redux/RTK) |
| Tables | TanStack Table 8 (`components/data-table/*`): `useReactTable` in **manual** mode — the server paginates, sorts and filters |
| HTTP | axios, single instance in `src/api/client.ts`, `baseURL: '/api'`, `withCredentials: true` (the session cookie is HttpOnly; axios echoes the `XSRF-TOKEN` cookie as `X-XSRF-TOKEN` for unsafe methods) |
| Forms | react-hook-form 7 + zod 4 via `@hookform/resolvers/zod` |
| UI | shadcn/ui on Radix, Tailwind v4, `lucide-react` icons, `sonner` toasts, `recharts` |
| Client state | React context providers in `src/context/` only — no store library is installed | Add `src/stores/` + a library only when state must outlive routing |
| Tests | Vitest 4 in **browser mode** (Playwright/Chromium) |

Path alias: `@/` → `frontend/src/` (declared in both `vite.config.ts` and `tsconfig.app.json`).
Always import with `@/…`; relative paths are only used inside a feature folder (`./student-form-dialog`).

## Folder map

| Folder | Purpose | Notes |
| --- | --- | --- |
| `src/api/` | axios client, types, query keys, one module per resource (`students.ts`, `student-enrollments.ts`, `zones.ts`, `schools.ts`, `programmes.ts`, `courses.ts`, `academic-years.ts`, `terms.ts`, `school-classes.ts`, `staff.ts`, `class-courses.ts`, `attendance-sessions.ts`, `attendance-records.ts`, `coursework-results.ts`, `annual-exam-results.ts`, `fee-types.ts`, `fee-structures.ts`, `invoices.ts`, `payments.ts`, shared `result-status.ts`, `invoice-status.ts`, `payment-status.ts` and `currency.ts`) plus `auth.ts` for `/api/auth/**` and `imports.ts` for `/api/imports/**`, and shared option loaders (`lookups.ts`, including composite labels) | The only place that knows URL paths. `invoices.ts` declares its type by hand because `InvoiceResponse` has no `fields`, and it carries the one option loader outside `lookups.ts` (`listInvoiceOptions()`) because a payment stores a bare `invoiceId` |
| `src/features/<module>/` | Page + `columns.tsx` + `search.ts` + dialogs + zod schema | `index.tsx` exports the page component |
| `src/features/imports/` | The bulk-import screen: `index.tsx`, the dependency-free CSV codec `csv.ts` (+ `csv.test.ts`) and the one mutation behind both halves `use-import-mutation.ts` | The only feature with no resource table — see [Bulk import](#bulk-import) |
| `src/features/dashboard/` | `home.tsx` (`/`) and group module launchers | Home renders the role-scoped dashboard snapshot. Group pages list modules from the shared registry. |
| `src/features/auth/` | `sign-in.tsx` (the form), `queries.ts` (the session probe), `user-menu.tsx` (account menu + logout), `search.ts` (the `redirect` parser) and `schema.ts` | The one feature that is not a module — see [Authentication in the SPA](#authentication-in-the-spa) |
| `src/routes/` | TanStack file routes; thin: parse search → render feature | No business logic |
| `src/components/ui/` | shadcn primitives | Generated; excluded from coverage and knip |
| `src/components/layout/` | The one shell (`dashboard-layout`), `app-sidebar`, `header`, `main`, `footer`, `app-title` and the nav registry `data/sidebar-data.ts` | The registry is the single navigation truth — see [The nav registry](#the-nav-registry) |
| `src/components/data-table/` | Table pieces: `pagination` (`pageSizes` prop), `toolbar` (faceted filters, column visibility, optional search), `column-header` | Used by every implemented module: `/academics/zones`, `/academics/schools`, `/academics/programmes`, `/academics/courses` (+ offerings), `/academics/academic-years` (+ terms), `/academics/classes`, `/people/students`, `/people/staff`, `/people/enrollments`, `/people/attendance` (+ records), `/people/results` (+ annual exams), `/finance/fees` (+ structures), `/finance/invoices` and `/finance/payments` |
| `src/components/crud/` | Cross-module page shell: `PageHeading`, `ModuleTabs`, `ListError`/`ListSkeleton`/`ListEmpty`, details + delete dialogs, `useSaveMutation`/`useDeleteMutation` | Use these instead of rewriting them per module. `RecordDetailsDialog` takes an optional `children` slot for a nested collection |
| `src/hooks/` | `use-table-url-state` (page/size ⇄ URL), `use-server-sort` (`?sort=` ⇄ `SortingState`), `use-mobile` | URL-state helpers live here |
| `src/lib/` | `utils.ts` (`cn`), `list-search.ts` (parsers shared by every `validateSearch`), `dates.ts` (`LocalDate` ⇄ `yyyy-MM-dd`, no timezone drift), `money.ts` (`formatAmount`/`formatMoney` + `CURRENCY_LABELS`), `cookies.ts`, `handle-server-error.ts`, `show-submitted-data.tsx` | Pure helpers |
| `src/context/`, `src/config/`, `src/styles/`, `src/assets/` | theme/direction/font/layout/search providers, fonts, Tailwind entry `styles/index.css` | Template infrastructure |
| `src/test-utils/` | render helpers for Vitest (`cookies.ts`) | Excluded from coverage |

## Routing

- File-based: a file's path **is** the URL. `src/routes/_authenticated/academics/schools/index.tsx`
  → `/academics/schools`. `_authenticated` is a layout route (`route.tsx`) with no URL segment.
- Every page sits under one of four group prefixes — see [Grouped module URLs](#grouped-module-urls).
  Any other top-level URL falls through to `(errors)/404`.
- Error routes live in the pathless `(errors)` group: `401`, `403`, `404`, `500`, `503`. The
  navigable error *page* is `/errors/$error` (`routes/_authenticated/errors/$error.tsx`), which renders
  inside the one shell and therefore adds no `Header` of its own.
- `/sign-in` is the one page in the pathless `(auth)` group: no shell, no providers, no guard. It is
  where `_authenticated` sends an anonymous visitor — see
  [Authentication in the SPA](#authentication-in-the-spa).
- Never edit `src/routeTree.gen.ts`; the Vite plugin regenerates it on `npm run dev`/`build`.
- Route files are the only place allowed to use `createFileRoute`, `Route.useSearch()` and
  `Route.useNavigate()`. They also carry
  `/* eslint-disable react-refresh/only-export-components */` because they export `Route` next to a
  component — keep that comment in new route files.

### Grouped module URLs

Four groups own the URL space (decision D4 in `ROADMAP.md`): **Academics** `/academics/*`,
**People** `/people/*`, **Finance** `/finance/*` and **System** `/system/*`. `/` is the home dashboard;
there are no flat module URLs and no redirects.

- `routes/_authenticated/route.tsx` is the guard **and** the shell (decision D18): `beforeLoad` runs
  the `/api/auth/me` probe, then the component renders `SearchProvider` → `LayoutProvider` →
  `components/layout/dashboard-layout.tsx`. That one layout owns the vertical sidebar (`AppSidebar`),
  the content inset and the footer for **every** screen — `/`, the four group dashboards, every module
  and `/errors/$error`. There is no `GroupLayout`, no `LauncherLayout`, no group switcher and no
  per-group `route.tsx`; a lecturer and a national administrator walk the same tree and see different
  entries (see [Role-aware UI](#role-aware-ui)).
- `routes/_authenticated/index.tsx` is `/` (`features/dashboard/home.tsx`), the role dashboard reached
  from the first sidebar and command menu entry. It fetches one scoped snapshot and uses the shared
  registry for shortcuts. The school office sees its action panels ahead of the summary cards.
- `routes/_authenticated/<group>/index.tsx` is the group module launcher
  (`features/dashboard/groups/<group>.tsx`), and `routes/_authenticated/<group>/$module.tsx` is the
  group's catch-all: any unmapped single segment (`/system/help-center`) renders `ComingSoonPage`
  **inside the shell**. Adding a real module means creating
  `routes/_authenticated/<group>/<module>/index.tsx`, which then takes precedence — you do not edit the
  catch-all and you do not add a top-level route. Every sidebar entry is a real screen now;
  `/system/help-center` is the only URL that still falls through.
- The top bar is a **page** element (`components/layout/header.tsx`, which carries the sidebar
  trigger), not part of the shell: each dashboard and module page renders its own `<Header>` with
  `Search`, `ThemeSwitch` and `ConfigDrawer`. Because the shell always provides the
  `SidebarProvider`, `ConfigDrawer` has no sidebar-less mode any more.
- Settings moved with the group: `/system/settings`, `/system/settings/account`, `.../appearance`,
  `.../notifications`, `.../display`. `/settings/*` no longer exists.

### The nav registry

`components/layout/data/sidebar-data.ts` is the **single navigation truth**:

| Export | Shape | Used by |
| --- | --- | --- |
| `moduleGroups` | `ModuleGroup[]` — `{ id, title, description, icon, to }` | Group launchers and `$module` pages |
| `moduleGroupById` | `Record<ModuleGroupId, ModuleGroup>` | `routes/_authenticated/<group>/$module.tsx` |
| `navByGroup` | `Record<ModuleGroupId, NavGroup[]>` | `visibleNavGroups` / `visibleNavSections`, the group dashboards |
| `moduleTitle` | `(groupId, slug) => string \| undefined` | `ComingSoonPage` heading |
| `visibleNavGroups` | `(groupId, role) => NavGroup[]` | Group navigation, including dashboard shortcuts through `moduleShortcuts` |
| `visibleNavSections` | `(role) => NavGroup[]` | `AppSidebar`, `CommandMenu` — the four groups flattened into the one shell |

Register a module **once**, in `navByGroup[groupId]`, with a `url` prefixed by `/${groupId}/`.
`sidebar-data.test.ts` enforces unique ids, URLs **and section titles** (the shell keys on the title),
one dashboard per group, every URL inside its own group prefix, that no role is left with an empty
sidebar, that no screen is unreachable for all seven roles at once, and what each role sees (the
school office's narrowed set is pinned exactly); never restate a module list in a component.

### Role-aware UI

The server is the enforcement (`specs/10-api-contract.md` §7: reads need any session, each resource has
one writer column), so the SPA only avoids offering what would `403`:

- **Navigation is one registry, filtered by role.** Every entry may carry `roles: readonly RoleName[]`
  (`SUPER_ADMIN` | `NATIONAL_ADMIN` | `ZONAL_ADMIN` | `SCHOOL_ADMIN` | `LECTURER` | `CLASS_REP` |
  `STUDENT`, from `api/auth.ts`). The arrays are built from six constants in the registry, so they are
  not restated per entry: `SENIOR_OFFICES` (the three offices above a school — super, national and
  zonal — for the national catalogue: zones, schools, programmes, academic years & terms and fee types
  & structures), `SENIOR_OFFICES_AND_LECTURERS` (courses), `ADMINISTRATORS` (the four offices, for
  staff, users & roles and bulk import), `ADMINISTRATORS_AND_LECTURERS` (classes, enrollments),
  `REGISTER_KEEPERS` (students, attendance — the office, the lecturer and the representative) and
  `ADMINISTRATORS_AND_STUDENTS` (invoices, payments). The school office's sidebar is therefore
  narrowed: *Classes* under Academic setup, *Invoices* and *Payments* under Billing, plus its people,
  results, users & roles, bulk import, help and settings screens; the national catalogue and the price
  list belong to the three offices above it (`sidebar-data.test.ts` pins that exact set). Marks
  (`/people/results`) and the workspace screens (help center, settings) carry no `roles` at all: every
  role may read them.
  `visibleNavGroups(groupId, role)` drops the entries the role may not reach, a collapsible that loses
  all its children, and a section that loses all its items; `visibleNavSections(role)` flattens the
  four groups for the one shell. `AppSidebar`, `CommandMenu` and `HomeDashboard` all call one of them
  with `useCurrentUser().data?.role`; **no component keeps its own module list**.
- **An unknown role (`undefined`) sees everything**, because the probe has not answered yet and the
  `_authenticated` guard owns that case — flickering an office's own entries would be worse than a
  moment of extra nav.
- **Write affordances come from the server's permission list.** `AuthUserResponse.permissions`
  (`RoleEnum.permissions()`: `zones:write`, `roles:write`, `users:write`, `catalogue:write`,
  `schools:write`, `zone-schools:write`, `school-data:write`, `attendance-sessions:write`,
  `attendance-records:write`, `results:write`, `imports:write`) is the whole gate.
  `features/auth/queries.ts#useCan(permission)`
  answers for one area and `<Can permission='…'>` (`components/crud/can.tsx`) wraps the per-row
  Edit/Delete/Reset buttons of every `columns.tsx`, with the permission of that resource's writer
  column — a national administrator reads the schools table without an Edit button, a zonal one gets
  one. Delete/reset dialogs stay wired but unreachable.
- **`PageHeading` takes the permission of its own "Add …"** (`permission` is a required prop), so the
  button is right on every screen: the marks pages ask for `results:write`, the register for
  `attendance-records:write`, the sessions for `attendance-sessions:write`, the rest for its office's
  area. A lecturer therefore keeps "Add result" and gets none on `/finance/invoices`, and the school
  office sees the marks table without the button. There is no coarse "can write anything" gate.
- **Adding a rule** means one `roles` array on the registry entry, or one `<Can permission>` around the
  control — never a second copy of the nav, never a role→button table in a component, and never a
  per-endpoint check in the client.

### Two-resource modules

Eight sidebar entries are backed by two endpoints each — academic years (+ terms), classes (+ class
years), courses (+ offerings), attendance (+ records), results (+ coursework and annual exams), fee
types (+ structures) and users (+ roles) — and `/finance/invoices` carries a third route (the billing
run) beside its list, because the tab strip is about one sidebar entry, not about a resource count. The
convention (decision D1 in `ROADMAP.md`)
is **one route per resource plus a shared tab strip** — not tabs inside a single route, because each
resource needs its own `page`/`size`/`sort` and therefore its own `validateSearch`.

- Routes are siblings in one folder: `routes/_authenticated/academics/academic-years/index.tsx` →
  `/academics/academic-years` and `.../academic-years/terms.tsx` →
  `/academics/academic-years/terms`. The first route is the sidebar URL; the second is reached
  through the tabs or a deep link.
- `features/<module>/tabs.ts` exports the `ModuleTab[]` (`{ label, to }`) for the whole entry;
  `components/crud/module-tabs.tsx` renders it with `TabsTrigger asChild` + `Link`, so a tab click is
  a real navigation.
- Each page renders `<ModuleTabs value='<its own route>' tabs={…} />` between `PageHeading` and the
  `Card`, and keeps its own feature folder, `search.ts`, `schema.ts`, `columns.tsx` and `api/*.ts`.
- Do **not** share search state across the two routes: a filter that belongs to one resource
  (`academicYearId`) is not part of the other resource's URL.
- `/people/attendance` is the first **master-to-detail** pair: sessions on
  `/people/attendance` and per-student marks on `/people/attendance/records`. A record keeps a bare
  `attendanceSessionId`, so the records table labels it from `listAttendanceSessionOptions()` mapped
  into a `sessionLabels` `Map` (id → `classCourse · term · date`); the session roster dialog derives
  the class from `session.classCourseId` before listing the enrolled students.
- `/people/results` pairs two **independent** resources instead of a master and its detail:
  coursework marks on `/people/results` and annual exam marks on
  `/people/results/annual-exams`. Nothing links one route to the other, a coursework row carries a
  `term` `Ref` while an annual row has no term at all, and both label the bare `classCourseId` from
  `listClassCourseOptions()` mapped into a `classCourseLabels` `Map`. `ResultStatus` is derived by
  `ResultSupport`, so no form and no `*Input` type carries it. `features/results/` holds what the two
  pages share: `tabs.ts` and `schema.ts` (`RESULT_STATUS_LABELS`, `formatMark`, and the `markField` /
  `maxMarkField` both schemas reuse), while `api/result-status.ts` holds the enum both api modules
  import.
- `/finance/fees` pairs two resources that depend one way: the fee-type catalogue on
  `/finance/fees` and the national amounts on `/finance/fees/structures`. A structure stores
  `feeTypeId` in the request, and its response carries `feeType` as a `Ref`, so the table needs no
  lookup map — only the form and the relationship itself use `listFeeTypeOptions()` (`CODE · Name`).
  The price list is national (decision D13), so `/api/fee-structures` has **no filters** and the
  toolbar only carries column visibility; fee types are the same. `features/fees/` holds what the two
  pages share: `tabs.ts` and `schema.ts` (`amountField`, `currencyField`), while `api/currency.ts`
  holds `CurrencyEnum` and `lib/money.ts` formats amounts (`1,250.00 USD` — a code, never a symbol,
  because `ZWG` has none).

### Nested collections

`/finance/invoices` is the one module whose payload carries a nested, editable collection, and it sets
the pattern:

- The api type carries the collection (`Invoice.items`), so the page never fetches it separately: the
  table, the details dialog and the form all read the row they already hold. The
  `GET /api/invoices/{id}/items` endpoint exists but is deliberately unmodelled.
- The dialog edits it with `useFieldArray` (`features/invoices/invoice-form-dialog.tsx`): one row per
  entry, `append`/`remove`, and `FormField` names built from the index (`items.${index}.feeTypeId`) so
  each row keeps its own `FormMessage` without manual error plumbing.
- Invoice forms show quantity, unit price and line total, and new lines default to one unit.
  The live invoice total sums quantity times the rounded unit price for each line. Edit forms
  load the saved unit price, while details display the returned line total.
- `PUT` replaces the collection, so the form always submits the full set — never a diff.
- Bean validation indexes arrays as `items[0].amount` while react-hook-form expects `items.0.amount`,
  so the dialog rewrites the keys before `form.setError` and renders the array-level `items` message
  under the rows. Business `400`s and unknown-reference `404`s go to the root slot as usual.
- `RecordDetailsDialog`'s optional `children` slot is where the read-only table of lines goes, so no
  module needs a bespoke details dialog.

### Drill-down links between modules

`/finance/invoices` → `/finance/payments` is the pattern (its invalidation half is decision D7):

- The source row links with a **typed** `<Link to='/finance/payments' search={…}>`, never a hand-built
  URL string. A typed `Link` has to name every required search param, so the defaults live in the
  target module: `invoicePaymentsSearch(invoiceId)` in `features/payments/search.ts` returns a whole
  `PaymentSearch` (`page: 0`, the module's default size and sort, plus the id), and
  `features/invoices/columns.tsx` imports it. Importing another feature's `search.ts` is fine for
  exactly this; importing its components is not.
- The target reads the id from its own `validateSearch` (`?invoiceId=` is just a filter there), so a
  deep link, a manual URL edit and a click behave identically and Back returns to the unfiltered list.
- A row that carries a **bare id** (`PaymentFields.invoiceId`) is named by an option loader in the
  *parent's* api module — `listInvoiceOptions()` in `api/invoices.ts` (`page=0&size=100`), key
  `queryKeys.invoiceOptions` under `['invoices']` so a payment save refreshes the labels. The target
  builds a `Record<number, string>` for its cells and keeps a `#id` fallback for anything outside the
  option window.
- A faceted filter resolves its chip by looking the selected value up in `options`, so the target
  synthesises `{ label: 'Invoice #N', value: String(id) }` when `?invoiceId=` falls outside that
  window — otherwise the filter would apply invisibly.
- The target can pre-select: `PaymentFormDialog` takes `defaultInvoiceId={search.invoiceId}`, so "Add
  payment" on a drilled-in list already names the invoice.
- If the write changes the source rows (a payment recalculates its invoice), pass
  `alsoInvalidate: [['invoices']]` to `useSaveMutation`/`useDeleteMutation` — never call
  `invalidateQueries` from a component.

### A command outside the CRUD save (D21)

`PUT /api/zones/{zoneId}/schools/{schoolId}` has no body and is not a `*Request` save, so it gets no
create/update pair. The precedent is `ResetPasswordDialog`'s `POST /api/users/{id}/password`: the page
holds a plain `useMutation` and invalidates the affected prefixes itself.

- `/academics/zones` has a row button — the `School` icon, `aria-label='Schools in this zone'`, **not**
  wrapped in `<Can>` — that opens `features/zones/zone-schools-dialog.tsx`. Every signed-in role may read
  which schools a zone supervises; the dialog gates its form on `useCan('zone-schools:write')`
  (national office, zonal office, super administrator) and shows a one-line explanation otherwise.
- The dialog reads the members with `GET /api/schools?zoneId=` (`listSchools({ …, zoneId })`), and only
  a permitted caller fetches the candidates (`enabled: open && canAssign && zoneId !== undefined`). The
  candidate list is every active school minus the members: `assignableSchools()` and
  `schoolOptionLabel()` live in `features/zones/school-assignment.ts` so `school-assignment.test.ts`
  can cover the filtering and the `Name · Zone` label without a browser.
- `assignSchoolToZone(zoneId, schoolId)` (`api/zones.ts`) answers the updated school; the mutation
  invalidates `['schools']` — the members query is keyed `queryKeys.schools({ scope: 'zone-members', … })`
  — toasts `"<school> is now in <zone>"`, clears the picker, and resets the pick on close from the
  dialog's `onOpenChange` (no `setState` in an effect). Errors are toasted through `normalizeApiError`.

### URL as state (mandatory)

Table page/size/sort/filters are **URL search params**, not `useState`:

1. Each feature owns its contract in `features/<module>/search.ts`: the `ThingSearch` type,
   `<MODULE>_SORT_FIELDS` (the controller's `sortableFields()` plus `id, createdAt, updatedAt`),
   `<MODULE>_DEFAULT_SORT` and `parseThingSearch`. The parser is assembled from
   `src/lib/list-search.ts` (`parsePage`, `parsePageSize`, `parsePositiveInt`, `parseEnum`,
   `parseOptionalEnum`, `normalizeSort`) so every module clamps identically — and it is unit-tested.
2. The route declares `validateSearch: parseThingSearch`; nothing else. No parsing logic in the
   route file (it is excluded from coverage).
3. The page takes `search` + `onSearchChange` and wires three pieces:
   - `useTableUrlState` (page/size ⇄ `pagination`) with `pageKey: 'page'`, `pageSizeKey: 'size'`
     and `pageNumbering: 'zero-based'` — the backend's `page` **is** TanStack's `pageIndex`;
   - `useServerSort` (`?sort=` ⇄ `SortingState`, allow-listed, resets to page 0);
   - `columnFilters` **derived from `search`** plus an `onColumnFiltersChange` that writes the
     filter back through `onSearchChange`. Deriving (not `useState`) keeps back/forward and deep
     links correct.
4. The route translates that into `navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })`.

Column ids may be **dotted** (`course.name`, `lecturer.lastName`) when the controller sorts on a
related row. A faceted filter then reuses the same column id (`columnId: 'course.name'`), so one map
holds both the sort key and the filter key — see `features/class-courses/`.

The table runs in **manual** mode (`manualPagination`, `manualSorting`, `manualFiltering`,
`pageCount: result.totalPages`) because the server paginates. Consequence: a search box would only
filter the current page, so `DataTableToolbar` takes `showSearch={false}` until the resource has a
backend `q` param. Column ids in `columns.tsx` **are** the backend sort field names.

The same honesty rule applies to filters: `BaseCrudController.list()` accepts `schoolId`, `status`,
… for *every* resource, but a controller that does not override `specification()` silently ignores
them. Render a faceted filter only for a filter the resource actually declares in
`10-api-contract.md` — `/api/schools` declares only `zoneId` (D21), which no table column filters on
because the schools dialog reads it, and `/api/programmes` and `/api/courses` declare none, so those
pages derive no `columnFilters` state and their toolbars carry column visibility only.

Consequences: deep links and back/forward work, and the sort allow-list in `search.ts` is the
frontend half of the backend allow-list (see `31-frontend-backend-sync.md`).

## Authentication in the SPA

`specs/10-api-contract.md` §7 is the contract; this is how the SPA consumes it. Three pieces, one owner
each:

| Piece | File | Does |
| --- | --- | --- |
| API module | `src/api/auth.ts` | `signIn` (CSRF token first, then `POST /api/auth/login`), `fetchCurrentUser` (`GET /api/auth/me`, `401` → `null`), `signOut` (a `401` is tolerated), `isUnauthorized`, and the one role list the shell and the roles form read: `ROLE_NAMES` (seven names), `RoleName`, `ROLE_LABELS`, `OFFICE_ROLES`, `OFFICE_LABELS`, `ROLE_OFFICES` (role → office, mirroring `RoleEnum.office()`, which the user form reads to show the one scope field a role can have), plus the `Permission` union the write gates use |
| Session probe | `features/auth/queries.ts` | `currentUserQueryOptions` on `queryKeys.currentUser` — `retry: false`, `staleTime` of five minutes so a navigation is not a round trip; `useCurrentUser()` for the chrome, `useOwnSchool()` for the campus a school office writes to (`AuthUserResponse.school`, `null` above a school), `useCan('<area>:write')` / `<Can>` for a resource's write affordances — the same gate a `PageHeading`'s `permission` uses |
| Guard | `routes/_authenticated/route.tsx` | `beforeLoad` → `queryClient.ensureQueryData(currentUserQueryOptions)`; `null` throws `redirect({ to: '/sign-in', search: { redirect: location.href } })` |

- **Every screen is guarded, `/` included**, because `/` is `routes/_authenticated/index.tsx`. An
  anonymous visitor gets `/sign-in?redirect=<the url it asked for>` and is returned there after
  signing in. `parseSignInSearch` (`features/auth/search.ts`) keeps the param only as a rooted
  single-slash path, so `?redirect=https://evil.example`, `//evil.example` and `/\evil.example` are
  dropped — the sign-in page is not an open redirect. `(auth)/sign-in.tsx` sends an already signed-in
  visitor on to the target instead of showing the form.
- `GET /api/auth/csrf` runs before the login POST, because login is CSRF-protected; axios then echoes the
  `XSRF-TOKEN` cookie by itself (`withCredentials` in `api/client.ts`). A successful login seeds the probe
  with `setQueryData`, so the guard does not re-ask `/api/auth/me` on the way in.
- **Logout** is `features/auth/user-menu.tsx`, mounted once in the shell (`AppSidebar`'s footer). It
  posts `/api/auth/logout`, clears the query cache and pushes `/sign-in`.
- **An expired session is not an error toast.** `main.tsx` checks `isUnauthorized` in the query and
  mutation cache `onError`; a `401` sets `currentUser` to `null` and re-runs the router, so the guard
  bounces to `/sign-in` instead of every table rendering an error row.
- **Not built yet**: row-level scoping (which school, which zone a caller may touch — T1c). The
  `zone`/`school` refs from the probe are what those scopes will read; `/academics/zones` and its
  *Schools in this zone* dialog already use them for their labels, and every school-office form locks its
  campus to the probe's `school` (see *Forms*). Lists and facets are still open: the next T1c slice.
## Data fetching

- One module per resource in `src/api/`, e.g. `students.ts`:
  `StudentFields` (typed from `11-resource-fields.md`), `Student = ResourceResponse<StudentFields>`,
  `StudentInput` (the `*Request` payload), `StudentListParams`, and plain `async` functions
  (`listStudents`, `createStudent`, `updateStudent`, `deleteStudent`).
  Option loaders shared by several modules live in `src/api/lookups.ts`
  (`listSchoolOptions`, `listFeeTypeOptions`, built on `listOptions`) and map to `{ id, label }`.
  They are suffixed `…Options` because `listSchools`/`listUsers` in the per-resource modules are the
  pageable list endpoints. There is no `listUserOptions`: the students and staff forms derive their
  account instead of picking one (D22).
- Query keys are centralised in `src/api/query-keys.ts`. List keys take the params object
  (`queryKeys.students(params)`, `queryKeys.schools(params)`, `queryKeys.programmes(params)`,
  `queryKeys.courses(params)`), detail keys take the id (`queryKeys.student(id)`), and static option
  keys are constants (`queryKeys.schoolOptions`, `queryKeys.feeTypeOptions`; no `userOptions`, D22). Add a key **before**
  writing the `useQuery`; option keys stay under the resource prefix (`['schools', …]`) so saving a
  record invalidates the option lists with it. Ship a `getX` only if a detail route consumes it —
  `getClassCourse` (the attendance roster) is the only one in the repo today, and `/schools`,
  `/programmes`, `/courses` and `/students` have no detail page, so they have none and knip reports
  no unused export.
- Home fetches one `GET /api/dashboard` snapshot with a 60 s `staleTime`, keyed by account, role,
  and scope. Successful mutations invalidate the dashboard prefix. The shared registry filters
  shortcuts for the viewer, and a register shortcut selects its session using `rosterSessionId`.
- Mutations come from `src/components/crud/`: `useSaveMutation` (create vs update by id, invalidates
  the resource prefix, toasts) and `useDeleteMutation` (soft delete + error toast). Field errors stay
  in the form dialog. Do not hand-roll cache updates. Both accept
  `alsoInvalidate: readonly (readonly unknown[])[]` — key prefixes of *other* resources the write
  recalculates (`[['invoices']]` on both payment mutations, because `PaymentService` rewrites the
  invoice balance and status) — so the cross-resource refresh needs no `invalidateQueries` in a
  component (decision D7).
- The page reads `isError` → `ListError` with `refetch()`, `isPending`/no data → `ListSkeleton`, and
  always renders pagination from the server's `totalPages` (never from a local guess).

## Errors

`normalizeApiError(error)` (`src/api/client.ts`) returns `{ status?, message, fieldErrors }`:

- API `message` as an object → `fieldErrors` plus the generic
  "Please correct the highlighted fields." (feed them into the form).
- API `message` as a string → that string (e.g. the `409` duplicate text).
- Non-axios error / missing body → `error.message` or a generic fallback.

Show `message` in a toast (`toast.error(...)`) and `fieldErrors` on the corresponding inputs. A form
dialog catches its own rejected `mutateAsync`: `fieldErrors` go to `form.setError(field, …)`, and a
string `message` (the `409` duplicate) goes to `form.setError('root', …)` and renders under the
fields — `/programmes` and `/courses` are the reference for that path, because their 409 body has no
`fieldErrors`. Never render a raw axios error object or assume `message` exists.

## Forms

- Schema per module in `features/<module>/schema.ts` using zod, exporting
  `type XFormValues = z.infer<typeof schema>`; messages are written for humans.
- `useForm<XFormValues>({ resolver: zodResolver(schema), defaultValues })`; ids are `number` in the
  schema, so `Select`s convert `String` ↔ `Number` explicitly.
- The dialog receives option lists (`schools`, `zones`, `feeTypes`, …) from the page's queries and is
  disabled until they resolve; the page owns the mutation (`mutateAsync`), the dialog owns only local
  form state.
- **The campus of a school-office write is not a choice.** `useOwnSchool()` reads
  `AuthUserResponse.school`: the student, staff, class and user dialogs show the campus as a read-only
  line ("Your office writes its own campus.") and send its id, and only an office above a school gets the
  `Select` — the server takes the school from the session either way (D19, `10-api-contract.md` §7). The
  list pages keep their `School` facet over every school, because reads stay open until the next T1c
  slice.
- **A student or staff record brings its own sign-in account** (D22): neither form has an account
  picker, and neither sends a `userId`. Create shows the derived credentials in one line — first initial
  + surname and `PERSON_INITIAL_PASSWORD` (`api/users.ts`, the mirror of the server constant) — and
  edit names the account the person already signs in with (`fields.user.label`, "Signs in as … . Reset
  the password from Users & roles."), because the server keeps that account. The `users` option loader
  is gone with the picker (`api/lookups.ts` has no `listUserOptions()`); the tests are
  `features/students/student-form-dialog.test.tsx` and `features/staff/staff-form-dialog.test.tsx`.
- The user form's scope field follows the selected role's office (`ROLE_OFFICES`): a `ZONAL_ADMIN` gets
  the `Zone` picker, a school-level role the `School` picker (or the read-only campus line), the super and
  national offices none — and only the one field that applies is sent (`zoneId` or `schoolId`).
- Create vs update is the same component with `student`/`record = null` meaning "create".
- A nested collection (`items`) is edited with `useFieldArray`, submitted whole, and previewed with a
  client-side sum the server recomputes — see [Nested collections](#nested-collections).
- Dates are `LocalDate` on the backend and `yyyy-MM-dd` strings in the schema: render
  `components/date-picker.tsx` and convert with `lib/dates.ts` (`toIsoDate`/`fromIsoDate`). The picker
  refuses future days by default (birth dates) and lists a century of years behind them; a field that
  may hold a future date passes `disabled={() => false}` and spreads
  `{...calendarWindow({ yearsForward: 10 })}`, because `react-day-picker`'s year dropdown only lists
  the months between `startMonth` and `endMonth` (see `features/academic-years` and
  `features/terms`). Never `new Date('2026-01-01')` — it parses as UTC and shifts the day.
- Deletes use an `AlertDialog` with `event.preventDefault()` before `onConfirm` so the dialog stays
  open while the mutation runs.

## Bulk import

`/system/imports` (`routes/_authenticated/system/imports/index.tsx` → `features/imports/`) loads records
from a spreadsheet through `GET`/`POST /api/imports` (`10-api-contract.md` §8). It is the one screen
with no resource table, and every difference is deliberate:

- **The browser parses the file.** `csv.ts` is a dependency-free RFC 4180 reader (quoted commas,
  doubled quotes, a stray quote mid-cell treated as text, newlines inside a cell, BOM, CRLF, blank
  lines dropped) plus the same writer for the template and the report; `readCsvFile()` uses
  `File.text()`. Only text cells are posted, so the server keeps its own coercion and no multipart
  endpoint is needed.
- **The catalog decides the columns.** `fetchImportCatalog()` (`api/imports.ts`, key
  `queryKeys.importCatalog`) drives the resource `Select`, the column summary, `templateRows()` and
  `toImportRows()`. Header matching is case- and order-insensitive; a header the resource does not
  declare is dropped and named in the "ignored columns" line instead of failing the file.
- **A blank cell is omitted**, never sent as `''`, so the server applies the column default (`status`
  → `ACTIVE`) or reports the missing required value — exactly as for a hand-written request.
- **Check, then commit.** `useImportMutation` is one mutation for both halves because the report has
  the same shape: "Check file" posts `dryRun: true`, and "Import N valid rows" stays disabled until
  that dry run answered and then posts the identical rows with `dryRun: false`. Nothing is written by
  the first half, so the preview cannot disagree with the commit.
- **`rowNumber` is the file line.** `toImportRows()` numbers the first data row 2 (the header is line
  1), which is what the server echoes, so the preview table, the badges and the downloadable report
  (`reportRows()` behind "Download report") all point at the line to fix.
- **`MAX_IMPORT_ROWS` mirrors `ImportService.MAX_ROWS`** (500): the page refuses a bigger file instead
  of letting the server `400` after the upload.
- **No URL state.** The page holds a `File` and its parse result, which no URL can carry, so the
  resource, the parsed table and the report are local state. The rules in
  [URL as state](#url-as-state-mandatory) are about paged lists, and there is no list here.
- **Office, four times over.** The nav entry carries the four administrator roles,
  `useCan('imports:write')` disables the file input and both buttons (and shows "Only administrators
  can import files"), and the server still answers `403` — the SPA only stops offering what would fail.
- **After a commit** the mutation invalidates `[report.resource]` (a list key prefix such as
  `['schools']`) when rows were created, so a dashboard or list opened next is fresh without a reload;
  a dry run invalidates nothing.
- **Covered by `csv.test.ts`** — parsing (quotes, newlines, BOM/CRLF, blank lines, header trimming),
  row mapping and numbering, ignored headers, the template, the CSV round-trip, report rows and the
  file-reading errors. The page stays a thin layer over those pure helpers.

## Billing run

`/finance/invoices/billing` (`routes/_authenticated/finance/invoices/billing.tsx` →
`features/invoice-billing/`) creates one term invoice per enrolled student through
`POST /api/invoices/bulk` (`10-api-contract.md` §9, decision D19). It is the second screen that is not a
paged list, and it is reached through the third tab of `/finance/invoices` (`features/invoices/tabs.ts`),
not through a sidebar entry of its own:

- **The server resolves the roster and knows the campus.** A page holds 100 rows, so the browser cannot
  tick a whole school; the page posts a `selector` (the classes that are ticked, empty meaning every
  class of the campus) together with the term, the currency and the fee lines. `studentIds` is unused for
  now: with no row multi-select in the SPA, "bill these five" is said by ticking their class. A
  student the selector does not resolve still comes back as a `FAILED` row, never as a silent omission.
- **The campus is not a choice.** A school office bills its own school, so the page reads
  `useCurrentUser().data.school` and never asks: `campusId = ownSchool?.id ?? search.schoolId`, the school
  field shows the campus name as a read-only line ("Your office bills its own campus"), and
  `schoolsQuery` is `enabled: !ownSchool` — only an office without a school (the system administrator)
  gets the `Select`, and only that office's `search.schoolId` is ever read. The server holds the same line
  (`10-api-contract.md` §9): another campus is a `403`, not a silently ignored field.
- **Classes are the campus's; the term picks the year.** A class is a static catalogue row (D24), so the
  page asks `listClassOptionsForSchool(campusId)` (`/school-classes?schoolId=…`), whose query key is
  `schoolClasses({ schoolId, options: true })` under the `school-classes` prefix. The query stays
  disabled until a campus is known, and the hint says so ("Choose a school to see its classes.", "This
  school has no classes yet."). Which enrolment of a ticked class is billed comes from the chosen term:
  the server refuses a class whose start-to-end range does not include the term's academic year.
- **Selection in the URL, payload on the page.** `parseBillingSearch` (`search.ts`) keeps `termId`,
  `schoolId`, `currency` and `classIds` in the URL, so "bill Form 2A for Term 1" is bookmarkable and
  the tab survives a reload — the rules of [URL as state](#url-as-state-mandatory) applied to a form.
  `schoolId` is the one field a school office never sets: it is there for the office that has to pick a
  campus, and the page ignores it whenever the session carries one. The fee lines, `onExisting` and the
  report are local state: they are what the run *does*, not what it is about. A new term or school clears
  the ticked classes, because a class only runs for some years and belongs to one campus.
- **Check, then bill.** `useBulkInvoiceMutation` is one mutation for both halves, exactly like
  `useImportMutation`: "Check" posts `dryRun: true`, "Bill N students" stays disabled until that dry run
  answered and then posts the identical body with `dryRun: false`. Any edit clears the report, so a
  committed run is always the one that was previewed.
- **The price list fills the blanks.** `listFeeStructures()` is read once and keyed `feeTypeId:currency`;
  an empty amount input shows the national price (D13) as its placeholder and is omitted from the
  request, so the server snapshots that price onto the invoice. A fee type with no price for the chosen
  currency says so under the input instead of failing the run.
- **`MAX_BULK_INVOICES` mirrors `InvoiceBillingService.MAX_STUDENTS`** (500) in the class hint, so a
  bigger school is billed one class at a time instead of by a `400`.
- **After a commit** the mutation invalidates `['invoices']` when anything was created — the list and the
  payment form's invoice picker both refresh.
- **Office only**, three times over: `useCan('school-data:write')` gates the page's buttons (and says
  "Only the school office can run billing"), the nav entry carries the four administrator roles, and the
  server answers `403` for anyone else, because `/api/invoices/**` is the school office's column.
- **Covered by `search.test.ts`** — the URL contract: defaults, a valid selection, the list read from
  both a comma-joined string and an array, dropped non-ids, and the currency fallback.

## Bulk enrollment

`/people/enrollments/new` creates one or many continuous enrollments with an initial class.
Campus, academic year, programme, study year and enrollment date live in URL state. Selected
students, the default class, class overrides and the report stay local to the run.

The page dry-runs the exact commit payload first and clears that preview after any edit. A school office
sees its session campus, and an unscoped office selects one. Students and classes are campus-filtered.
Enrollment details show dated class history and annual study records, including progression. Row
actions handle transfers, interruptions and returns. The annual exam form loads annual records from
`/student-enrollments/years`; attendance uses the session roster endpoint.

## Styling conventions

- Tailwind v4 utilities + `cn()` from `@/lib/utils`; no CSS modules, no styled-components,
  no inline `style` except for dynamic values.
- Semantic tokens only (`bg-background`, `text-muted-foreground`, `border-destructive/30`,
  `text-sm`), no hardcoded hex colours. Dark mode comes from the `theme-provider`.
- Layout uses the `Header` + `Main` components from `@/components/layout/*`; page structure is
  `Header` → `Main` → title block → `Card`.
- Icons are `lucide-react` components sized by the `Button`; icon-only buttons need `aria-label`.

## Lint, format, dead code — the traps

| Tool | Command | Traps |
| --- | --- | --- |
| ESLint (flat config) | `npm run lint` | `no-console` is an **error**; `import type` is mandatory (`consistent-type-imports`); `no-duplicate-imports`; hooks rules; `@tanstack/query` plugin. React-refresh rule must be disabled only in route files. |
| Prettier | `npm run format:check` | `semi: false`, `singleQuote: true`, `jsxSingleQuote: true`, `printWidth: 80`, `trailingComma: es5`, LF. Import order is enforced by `@trivago/prettier-plugin-sort-imports` (fixed list in `.prettierrc`); Tailwind classes are sorted by `prettier-plugin-tailwindcss` (`cn`/`clsx` aware) against `src/styles/index.css`. |
| TypeScript | `npm run build` (`tsc -b`) | `strict` + `noUnusedLocals`/`noUnusedParameters` — an unused import fails the build, not just lint. |
| knip | `npm run knip` | Reports unused files/exports/deps. Only `src/components/ui/**` is ignored (generated primitives, not analysed); everything else — `app-title.tsx`, `src/tanstack-table.d.ts` included — must be reachable, so a new unused file, export or dependency fails the gate. |

Never add a `// eslint-disable` unless the rule genuinely cannot apply (the route-file
`react-refresh` case is the established exception).

## Tests

`npm run test` = `vitest run --browser.headless` (real Chromium via Playwright; first run needs
`npm run test:browser:install`). Config lives inside `vite.config.ts` under `test`:
browser provider `playwright`, coverage excludes `components/ui`, `assets`,
`tanstack-table.d.ts`, `routeTree.gen.ts`, `test-utils`, and `routes/**`. See
`40-testing-and-quality.md` for what to cover. The URL-contract seams are covered today:
`src/lib/list-search.test.ts`, `src/lib/dates.test.ts`, `src/hooks/use-table-url-state.test.ts`,
`src/hooks/use-server-sort.test.ts`, and one `src/features/<module>/search.test.ts` per implemented
module (`students`, `staff`, `schools`, `zones`, `programmes`, `courses`, `academic-years`, `terms`,
`classes`, `class-courses`, `enrollments`, `attendance-sessions`,
`attendance-records`, `coursework-results`, `annual-exam-results`, `fee-types`, `fee-structures`,
`invoices`, `payments`, `invoice-billing`) — put new parsers there rather than in a route
file. `features/invoices/schema.test.ts` covers the line-item schema, the non-empty `items` rule, the
status labels and the `invoiceTotal()` preview, and `features/payments/schema.test.ts` covers the
payment schema, the blank-receipt rule and `PAYMENT_STATUS_LABELS`; `payments/search.test.ts` also
proves `invoicePaymentsSearch()` survives `parsePaymentSearch` (a drill-down URL round-trips).
`src/components/layout/data/sidebar-data.test.ts` guards the nav registry (unique ids and URLs,
every URL inside its group prefix, the school office's narrowed URL set)
and `src/context/search-provider.test.tsx` covers the palette over
that registry. `features/imports/csv.test.ts` holds the bulk-import codec (no `search.test.ts` — the
screen has no URL state), so its parsing and row-mapping rules are tested without a route.

