# 30 — Frontend architecture

Last verified: 2026-12-09

`frontend/` is a React 19 + TypeScript SPA. It is a shadcn/ui admin template with sixteen real
feature modules under `src/features/` — `schools`, `programmes`, `courses`, `class-courses`,
`academic-years`, `terms`, `classes`, `class-academic-years`, `students`, `lecturers`,
`enrollments`, `attendance-sessions`, `attendance-records`, `coursework-results`,
`annual-exam-results`, `fee-types` and `fee-structures` — all on the shared table stack.
`features/students/` is the richer reference
(faceted filter + option lists); `/academics/schools` is the plain one (no filters, no option
lists). Assume the template parts are "vendor code you may delete but not restyle by hand".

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
| `src/api/` | axios client, types, query keys, one module per resource (`students.ts`, `student-enrollments.ts`, `schools.ts`, `programmes.ts`, `courses.ts`, `academic-years.ts`, `terms.ts`, `school-classes.ts`, `class-academic-years.ts`, `lecturers.ts`, `class-courses.ts`, `attendance-sessions.ts`, `attendance-records.ts`, `coursework-results.ts`, `annual-exam-results.ts`, `fee-types.ts`, `fee-structures.ts`, `invoices.ts`, `payments.ts`, shared `result-status.ts`, `invoice-status.ts`, `payment-status.ts` and `currency.ts`) plus `auth.ts` for `/api/auth/**`, and shared option loaders (`lookups.ts`, including composite labels) | The only place that knows URL paths. `invoices.ts` declares its type by hand because `InvoiceResponse` has no `fields`, and it carries the one option loader outside `lookups.ts` (`listInvoiceOptions()`) because a payment stores a bare `invoiceId` |
| `src/features/<module>/` | Page + `columns.tsx` + `search.ts` + dialogs + zod schema | `index.tsx` exports the page component |
| `src/features/dashboard/` | `launcher.tsx` (`/`), `groups/<group>.tsx` (one dashboard per group), `use-counts.ts`, and the `kpi-card` / `count-bar-chart` / `planned-card` pieces | Counts come from `api/dashboard.ts#countResource`; a planned module renders `planned-card`, never demo data |
| `src/features/auth/` | `sign-in.tsx` (the form), `queries.ts` (the session probe), `user-menu.tsx` (account menu + logout), `search.ts` (the `redirect` parser) and `schema.ts` | The one feature that is not a module — see [Authentication in the SPA](#authentication-in-the-spa) |
| `src/routes/` | TanStack file routes; thin: parse search → render feature | No business logic |
| `src/components/ui/` | shadcn primitives | Generated; excluded from coverage and knip |
| `src/components/layout/` | Shells (`launcher-layout` without a sidebar, `group-layout` with one), `app-sidebar` + `group-switcher`, `header`, `main`, and the nav registry `data/sidebar-data.ts` | The registry is the single navigation truth — see [The nav registry](#the-nav-registry) |
| `src/components/data-table/` | Table pieces: `pagination` (`pageSizes` prop), `toolbar` (faceted filters, column visibility, optional search), `column-header` | Used by every implemented module: `/academics/schools`, `/academics/programmes`, `/academics/courses` (+ offerings), `/academics/academic-years` (+ terms), `/academics/classes` (+ class years), `/people/students`, `/people/lecturers`, `/people/enrollments`, `/people/attendance` (+ records), `/people/results` (+ annual exams), `/finance/fees` (+ structures), `/finance/invoices` and `/finance/payments` |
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
  navigable error *page* is `/errors/$error`
  (`routes/_authenticated/_launcher/errors/$error.tsx`), which renders inside the launcher shell and
  therefore adds no `Header` of its own.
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
**People** `/people/*`, **Finance** `/finance/*` and **System** `/system/*`. `/` is the launcher;
there are no flat module URLs and no redirects.

- `routes/_authenticated/_launcher/` (`route.tsx` + `index.tsx`) renders `LauncherLayout`
  (`components/layout/launcher-layout.tsx`): sticky top bar, **no sidebar**, and the group cards from
  `features/dashboard/launcher.tsx`. Since nothing here wraps the tree in a `SidebarProvider`, the
  launcher renders `<ConfigDrawer withSidebar={false} />`: the drawer's Layout section and its reset
  read the sidebar context and throw without a provider. Group shells use the default
  `<ConfigDrawer />` because `GroupLayout` provides one — keep that split if you move the drawer.
- `routes/_authenticated/route.tsx` is providers only — `SearchProvider` + `LayoutProvider` and an
  `<Outlet />`. The chrome belongs to the shells, which is what lets `/` be sidebar-free.
- `routes/_authenticated/<group>/route.tsx` renders `GroupLayout` with that group's `ModuleGroup`
  (`components/layout/group-layout.tsx`) and is the only place `AppSidebar` is mounted. It renders
  the sidebar scoped to that group plus a `GroupSwitcher` footer (other groups + "All groups").
- `routes/_authenticated/<group>/index.tsx` is the group dashboard
  (`features/dashboard/groups/<group>.tsx`), and `routes/_authenticated/<group>/$module.tsx` is the
  group's catch-all: any unmapped single segment (`/system/help-center`) renders `ComingSoonPage`
  **inside that group's shell**. Adding a real module means creating
  `routes/_authenticated/<group>/<module>/index.tsx`, which then takes precedence — you do not edit the
  catch-all and you do not add a top-level route. Every sidebar entry is a real screen now;
  `/system/help-center` is the only URL that still falls through.
- Settings moved with the group: `/system/settings`, `/system/settings/account`, `.../appearance`,
  `.../notifications`, `.../display`. `/settings/*` no longer exists.

### The nav registry

`components/layout/data/sidebar-data.ts` is the **single navigation truth**:

| Export | Shape | Used by |
| --- | --- | --- |
| `moduleGroups` | `ModuleGroup[]` — `{ id, title, description, icon, to }` | launcher cards, group switcher, `CommandMenu`, `LauncherLayout` top nav |
| `moduleGroupById` | `Record<ModuleGroupId, ModuleGroup>` | `routes/_authenticated/<group>/route.tsx` |
| `navByGroup` | `Record<ModuleGroupId, NavGroup[]>` | `AppSidebar` (through `visibleNavGroups`), `CommandMenu`, group dashboards |
| `moduleTitle` | `(groupId, slug) => string \| undefined` | `ComingSoonPage` heading |
| `visibleNavGroups` | `(groupId, role) => NavGroup[]` | `AppSidebar`, `CommandMenu` — the registry as one role sees it |

Register a module **once**, in `navByGroup[groupId]`, with a `url` prefixed by `/${groupId}/`.
`sidebar-data.test.ts` enforces unique ids and URLs, one dashboard per group and every URL inside its
own group prefix; never restate a module list in a component.

### Role-aware UI

The server is the enforcement (`specs/10-api-contract.md` §7: reads need any session, writes need
`ADMIN`), so the SPA only avoids offering what would `403`:

- **Navigation.** A nav entry may carry `roles: RoleName[]` (`ADMIN` | `LECTURER` | `STUDENT` |
  `GUARDIAN`, from `api/auth.ts`). Today only `/system/users-and-roles` does. `visibleNavGroups(groupId,
  role)` drops the entries the role may not reach, a collapsible that loses all its children, and a
  section that loses all its items. `AppSidebar` and `CommandMenu` both call it with
  `useCurrentUser().data?.role`; **no component keeps its own module list**.
- **An unknown role (`undefined`) sees everything**, because the probe has not answered yet and the
  `_authenticated` guard owns that case — flickering the admin's own entries would be worse than a
  moment of extra nav.
- **Write affordances.** `features/auth/queries.ts#useCanWrite()` is `true` only for `ADMIN`.
  `PageHeading` hides its `children` when it is false (every page passes only its "Add …" button), and
  `<AdminOnly>` (`components/crud/admin-only.tsx`) wraps the per-row Edit/Delete/Reset buttons in each
  `columns.tsx`. Delete/reset dialogs stay wired but unreachable.
- **Adding a rule** means one `roles` array on the registry entry, or one `<AdminOnly>` around the
  control — never a second copy of the nav, and never a per-endpoint check in the client.

### Two-resource modules

Eight sidebar entries are backed by two endpoints each — academic years (+ terms), classes (+ class
years), courses (+ offerings), attendance (+ records), results (+ coursework and annual exams), fee
types (+ structures) and users (+ roles). The convention (decision D1 in `ROADMAP.md`)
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
  `/finance/fees` and the per-school amounts on `/finance/fees/structures`. A structure stores
  `feeTypeId` and `schoolId` in the request, and its response carries both as `Ref`s, so the table
  needs no lookup map — only the form and the relationship itself use `listFeeTypeOptions()`
  (`CODE · Name`). The toolbar has one facet, keyed on the `school` column id and written to
  `?schoolId=` (the only filter `/api/fee-structures` has); fee types declare no filters at all.
  `features/fees/` holds what the two pages share: `tabs.ts` and `schema.ts` (`amountField`,
  `currencyField`), while `api/currency.ts` holds `CurrencyEnum` and `lib/money.ts` formats amounts
  (`1,250.00 USD` — a code, never a symbol, because `ZWG` has none).

### Nested collections

`/finance/invoices` is the one module whose payload carries a nested, editable collection, and it sets
the pattern:

- The api type carries the collection (`Invoice.items`), so the page never fetches it separately: the
  table, the details dialog and the form all read the row they already hold. The
  `GET /api/invoices/{id}/items` endpoint exists but is deliberately unmodelled.
- The dialog edits it with `useFieldArray` (`features/invoices/invoice-form-dialog.tsx`): one row per
  entry, `append`/`remove`, and `FormField` names built from the index (`items.${index}.feeTypeId`) so
  each row keeps its own `FormMessage` without manual error plumbing.
- Totals are **shown**, never sent: `invoiceTotal()` in `features/invoices/schema.ts` mirrors the
  server's sum for the live `formatMoney()` preview, and `InvoiceInput` carries only the lines.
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
`10-api-contract.md` — `/api/schools`, `/api/programmes` and `/api/courses` declare none, so those
pages derive no `columnFilters` state and their toolbars carry column visibility only.

Consequences: deep links and back/forward work, and the sort allow-list in `search.ts` is the
frontend half of the backend allow-list (see `31-frontend-backend-sync.md`).

## Authentication in the SPA

`specs/10-api-contract.md` §7 is the contract; this is how the SPA consumes it. Three pieces, one owner
each:

| Piece | File | Does |
| --- | --- | --- |
| API module | `src/api/auth.ts` | `signIn` (CSRF token first, then `POST /api/auth/login`), `fetchCurrentUser` (`GET /api/auth/me`, `401` → `null`), `signOut` (a `401` is tolerated), `isUnauthorized`, and the one `RoleEnum` list the shell and the roles form read: `ROLE_NAMES` (array), `RoleName` (derived union) and `ROLE_LABELS` |
| Session probe | `features/auth/queries.ts` | `currentUserQueryOptions` on `queryKeys.currentUser` — `retry: false`, `staleTime` of five minutes so a navigation is not a round trip; `useCurrentUser()` for the chrome and `useCanWrite()` (`role === 'ADMIN'`) for the write affordances |
| Guard | `routes/_authenticated/route.tsx` | `beforeLoad` → `queryClient.ensureQueryData(currentUserQueryOptions)`; `null` throws `redirect({ to: '/sign-in', search: { redirect: location.href } })` |

- **Every screen is guarded, `/` included**, because `/` is `routes/_authenticated/_launcher/`. An
  anonymous visitor gets `/sign-in?redirect=<the url it asked for>` and is returned there after
  signing in. `parseSignInSearch` (`features/auth/search.ts`) keeps the param only as a rooted
  single-slash path, so `?redirect=https://evil.example`, `//evil.example` and `/\evil.example` are
  dropped — the sign-in page is not an open redirect. `(auth)/sign-in.tsx` sends an already signed-in
  visitor on to the target instead of showing the form.
- `GET /api/auth/csrf` runs before the login POST, because login is CSRF-protected; axios then echoes the
  `XSRF-TOKEN` cookie by itself (`withCredentials` in `api/client.ts`). A successful login seeds the probe
  with `setQueryData`, so the guard does not re-ask `/api/auth/me` on the way in.
- **Logout** is `features/auth/user-menu.tsx`, mounted by both shells (the launcher header and
  `AppSidebar`'s footer — group shells have no header of their own). It posts `/api/auth/logout`, clears
  the query cache and pushes `/sign-in`.
- **An expired session is not an error toast.** `main.tsx` checks `isUnauthorized` in the query and
  mutation cache `onError`; a `401` sets `currentUser` to `null` and re-runs the router, so the guard
  bounces to `/sign-in` instead of every table rendering an error row.
- **Not built yet**: hiding or read-only-ing write affordances for roles other than `ADMIN` (the API
  already answers `403`), and row-level scoping. The `user` from the probe is what those gates will read.

## Data fetching

- One module per resource in `src/api/`, e.g. `students.ts`:
  `StudentFields` (typed from `11-resource-fields.md`), `Student = ResourceResponse<StudentFields>`,
  `StudentInput` (the `*Request` payload), `StudentListParams`, and plain `async` functions
  (`listStudents`, `createStudent`, `updateStudent`, `deleteStudent`).
  Option loaders shared by several modules live in `src/api/lookups.ts`
  (`listSchoolOptions`, `listUserOptions`, built on `listOptions`) and map to `{ id, label }`.
  They are suffixed `…Options` because `listSchools`/`listUsers` in the per-resource modules are the
  pageable list endpoints.
- Query keys are centralised in `src/api/query-keys.ts`. List keys take the params object
  (`queryKeys.students(params)`, `queryKeys.schools(params)`, `queryKeys.programmes(params)`,
  `queryKeys.courses(params)`), detail keys take the id (`queryKeys.student(id)`), and static option
  keys are constants (`queryKeys.schoolOptions`, `queryKeys.userOptions`). Add a key **before**
  writing the `useQuery`; option keys stay under the resource prefix (`['schools', …]`) so saving a
  record invalidates the option lists with it. Ship a `getX` only if a detail route consumes it —
  `getClassCourse` (the attendance roster) is the only one in the repo today, and `/schools`,
  `/programmes`, `/courses` and `/students` have no detail page, so they have none and knip reports
  no unused export.
- Dashboards never fetch pages: `src/api/dashboard.ts#countResource(resource, filters)` asks for
  `page=0&size=1` and returns `totalElements`, keyed by
  `queryKeys.dashboard(resource, filters)` with a 60 s `staleTime`. A dashboard is a snapshot, so a
  create elsewhere does not invalidate its counts — deliberate until the aggregate endpoint in
  `ROADMAP` T2 exists.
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
- The dialog receives option lists (`schools`, `users`) from the page's queries and is disabled until
  they resolve; the page owns the mutation (`mutateAsync`), the dialog owns only local form state.
- Create vs update is the same component with `student`/`record = null` meaning "create".
- A nested collection (`items`) is edited with `useFieldArray`, submitted whole, and previewed with a
  client-side sum the server recomputes — see [Nested collections](#nested-collections).
- Dates are `LocalDate` on the backend and `yyyy-MM-dd` strings in the schema: render
  `components/date-picker.tsx` and convert with `lib/dates.ts` (`toIsoDate`/`fromIsoDate`). The picker
  refuses future days by default (birth dates); academic calendars pass
  `disabled={() => false}`. Never `new Date('2026-01-01')` — it parses as UTC and shifts the day.
- Deletes use an `AlertDialog` with `event.preventDefault()` before `onConfirm` so the dialog stays
  open while the mutation runs.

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
module (`students`, `schools`, `programmes`, `courses`, `academic-years`, `terms`, `classes`,
`class-academic-years`, `lecturers`, `class-courses`, `enrollments`, `attendance-sessions`,
`attendance-records`, `coursework-results`, `annual-exam-results`, `fee-types`, `fee-structures`,
`invoices`, `payments`) — put new parsers there rather than in a route
file. `features/invoices/schema.test.ts` covers the line-item schema, the non-empty `items` rule, the
status labels and the `invoiceTotal()` preview, and `features/payments/schema.test.ts` covers the
payment schema, the blank-receipt rule and `PAYMENT_STATUS_LABELS`; `payments/search.test.ts` also
proves `invoicePaymentsSearch()` survives `parsePaymentSearch` (a drill-down URL round-trips).
`src/components/layout/data/sidebar-data.test.ts` guards the nav registry (unique ids and URLs,
every URL inside its group prefix) and `src/context/search-provider.test.tsx` covers the palette over
that registry.

