# Playbook — replace a `ComingSoonPage` with a real module

Reference material: `../30-frontend-architecture.md`, `../31-frontend-backend-sync.md`,
`../11-resource-fields.md`. Copy `features/students/` +
`routes/_authenticated/people/students/index.tsx` (faceted filter + option lists), or one of the plain
modules — `features/schools/`, `features/programmes/`, `features/courses/` + their
`routes/_authenticated/academics/<module>/index.tsx` (no filters, no option lists). Together they are
the reference implementation. Every module lives under its group prefix (`/academics`, `/people`,
`/finance`, `/system`) — never at the top level.

## 0. Preconditions

The backend endpoints exist and are documented in `../10-api-contract.md` (filters + sortable
fields) and `../11-resource-fields.md` (exact `fields` keys, request payload). If they are not, do
`add-backend-resource.md` first.

## 1. API module — `frontend/src/api/things.ts`

```ts
import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

export type ThingFields = {
  name: string
  school: Reference
}
export type Thing = ResourceResponse<ThingFields>
export type ThingInput = { name: string; schoolId: number }
export type ThingListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listThings(params: ThingListParams) {
  const response = await apiClient.get<SpringPage<Thing>>('/things', { params })
  return response.data
}
export async function createThing(input: ThingInput) {
  const response = await apiClient.post<Thing>('/things', input)
  return response.data
}
export async function updateThing(id: number, input: ThingInput) {
  const response = await apiClient.put<Thing>(`/things/${id}`, input)
  return response.data
}
export async function deleteThing(id: number) {
  await apiClient.delete(`/things/${id}`)
}
```

Types must match `../11-resource-fields.md` exactly — `Ref` → `Reference`, bare id → `number`.
A resource whose response is **not** the envelope (today only `/api/invoices`) declares its flat type by
hand instead of `ResourceResponse<TFields>` — see `api/invoices.ts`.

## 2. Query keys — `frontend/src/api/query-keys.ts`

```ts
things: (params?: unknown) => ['things', params] as const,
thing: (id: number) => ['things', id] as const,
```

Static option-list keys stay under the resource prefix (`schoolOptions: ['schools', 'options']`) so a
save invalidates the list and the option lists together. If the resource also needs an option loader
in `api/lookups.ts`, name it `listThingOptions` — `listThings` is the pageable list endpoint. A loader
only one module needs lives in that resource's own api module instead (`listInvoiceOptions()` in
`api/invoices.ts`) and still takes a key under its prefix (`invoiceOptions: ['invoices', 'options']`),
because the module that writes the parent relies on that prefix for its `alsoInvalidate`.

## 3. Zod schema — `frontend/src/features/things/schema.ts`

```ts
export const thingSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  schoolId: z.number().int().positive('School is required'),
})
export type ThingFormValues = z.infer<typeof thingSchema>
```

Mirror the backend's `@NotBlank`/`@NotNull`/`@Min`, and reuse its wording style.

## 4. Search contract — `frontend/src/features/things/search.ts`

```ts
import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type ThingSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export const THING_SORT_FIELDS = ['id', 'createdAt', 'updatedAt', 'name'] as const
export const THING_DEFAULT_SORT = 'name,asc'
export const THING_DEFAULT_PAGE_SIZE = 20

export function parseThingSearch(search: Record<string, unknown>): ThingSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, THING_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, THING_SORT_FIELDS, THING_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
```

`THING_SORT_FIELDS` must be the controller's `sortableFields()` **plus** `id, createdAt, updatedAt`.
Add a `search.test.ts` next to it (defaults, clamping, rejected sort, non-positive id) — this is the
only place the URL rules are allowed to live.

## 5. Columns — `frontend/src/features/things/columns.tsx`

A `thingColumns({ onView, onEdit, onDelete })` factory returning `ColumnDef<Thing>[]`. Column `id`s
**are** the backend sort field names (that is what `useServerSort` writes into `?sort=`). Sortable
columns use `DataTableColumnHeader`; the rest set `enableSorting: false`; the actions column sets
`enableHiding: false` and `meta: { tdClassName: 'text-right' }`.

## 6. Page — `frontend/src/features/things/index.tsx`

Copy `features/students/index.tsx`, which already is the whole pattern:

- props `{ search, onSearchChange }` — no local pagination/sort/filter state;
- `useTableUrlState({ pageKey: 'page', pageSizeKey: 'size', pageNumbering: 'zero-based' })`,
  `useServerSort({ sort, sortableFields, fallbackSort, onSortChange })`, and a `columnFilters` value
  **derived from `search`** (never `useState`);
- `useReactTable` with `manualPagination`/`manualSorting`/`manualFiltering` and
  `pageCount: result.totalPages`;
- `useQuery` for the list **and** for every option list (schools, users, …) used by the form;
- `useSaveMutation` / `useDeleteMutation` from `@/components/crud`, plus `PageHeading`, `ListError`,
  `ListSkeleton`, `ListEmpty`, `RecordDetailsDialog`, `DeleteRecordDialog`;
- `DataTableToolbar` with `showSearch={false}` (no backend `q` yet) and one faceted filter per
  filter the API **declares** in `../10-api-contract.md` — `BaseCrudController` accepts the same
  query params for every resource but a controller without a `specification()` override ignores
  them, so a chip there would filter nothing (`/schools` declares only `zoneId`, which the zones
  dialog reads and no table column filters on, and `/programmes` and `/courses` declare none — those
  pages have no chip). Feature modules keep their own `thing-form-dialog.tsx`.

Every table interaction calls `onSearchChange` — never `setState` for page/size/sort/filter.

## 7. Form dialog — `frontend/src/features/things/thing-form-dialog.tsx`

`useForm<ThingFormValues>({ resolver: zodResolver(thingSchema), defaultValues })`; reset with
`form.reset(...)` in an effect when the editing record changes; select fields map
`String(id)` ↔ `Number(value)`; call `await onSubmit(values)` inside a `try/catch` so a rejected
`mutateAsync` keeps the dialog open.

`LocalDate` fields stay `yyyy-MM-dd` strings in the schema and use `components/date-picker.tsx` with
`toIsoDate`/`fromIsoDate` from `@/lib/dates` (`fromIsoDate(field.value)` in, `toIsoDate(date)` out).
The picker blocks future days by default (the birth-date rule), so calendars pass
`disabled={() => false}`.

A nested, editable collection is edited with `useFieldArray` (`name`, `control`), rendered from
`fields` with `key={field.id}`, and addressed with index paths (`items.${index}.feeTypeId`).
Bean validation returns `items[0].amount` while react-hook-form wants `items.0.amount`, so rewrite the
keys before `form.setError` and render the array-level `items` message yourself. Show a client-side
total if the server derives one, but never send it. Reference: `features/invoices/`
(`../30-frontend-architecture.md` §Nested collections).

### Bare parent ids

A row whose parent is stored as a **bare id** (`PaymentFields.invoiceId`) names nothing on its own —
`features/payments/` is the reference:

- Load the labels from the parent's api module (`listInvoiceOptions()` in `api/invoices.ts`), not from
  a component: `page=0&size=100`, key under the parent prefix (`queryKeys.invoiceOptions`).
- Build a `Record<number, string>` once with `useMemo` and hand it to the column factory
  (`paymentColumns({ invoiceLabels })`); the cells fall back to `Invoice #<id>` for an id outside that
  window.
- The form picker writes the number: `value={String(field.value)}` /
  `onValueChange={(value) => field.onChange(Number(value))}`, and takes a `defaultInvoiceId` prop so a
  drill-down opens with the parent already chosen.
- A faceted filter on that id is keyed on a **column id**, and its values are `String(id)`. Because
  `DataTableFacetedFilter` resolves the chip by looking the value up in `options`, unshift a synthetic
  `{ label: 'Invoice #N', value: String(id) }` when the URL's id is not in the option list — otherwise
  the filter applies invisibly.

### Writes that recalculate another resource

When the service rewrites a *different* row (`PaymentService` recalculates the invoice), the other
list is stale until its cache is invalidated: pass `alsoInvalidate: [['invoices']]` to
`useSaveMutation` and `useDeleteMutation` (decision D7). The prefix must match the parent's keys —
which is why `invoiceOptions` lives under `['invoices']`. Never call `queryClient.invalidateQueries`
in a component; see `../30-frontend-architecture.md` §Data fetching.

### Drill-down from another module

- Source row action: `<Link to='/finance/payments' search={invoicePaymentsSearch(invoice.id)}>`,
  importing the helper from the target's `search.ts`. A typed `Link` has to name **every** required
  param, so the helper returns the whole target search (its defaults plus the id) — and its test proves
  the target's `parseThingSearch` reproduces it, so the two contracts cannot drift.
- Target: the param is an ordinary filter (`parsePositiveInt` in `search.ts`), so a deep link, a manual
  edit and a click all land in the same state and Back drops the filter.
- If the target's list is meant to open on that parent, wire the id into the form's default (above).

## 8. Route — `frontend/src/routes/_authenticated/<group>/<module>/index.tsx`

```tsx
/* eslint-disable react-refresh/only-export-components */
export const Route = createFileRoute('/_authenticated/academics/things/')({
  validateSearch: parseThingSearch,
  component: ThingsRoute,
})
```

The route imports `parseThingSearch` from `@/features/things/search` — it holds **no** parsing logic
(route files are excluded from coverage). Pass `search` and
`onSearchChange={(next) => navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })}`.

Do **not** touch `routes/_authenticated/<group>/$module.tsx` — the new route wins automatically.

Then register the URL once in `components/layout/data/sidebar-data.ts` under `navByGroup[<group>]`
(`{ title: 'Things', url: '/academics/things' }`). The sidebar, the command palette, the launcher and
the group dashboards all read that registry, and `sidebar-data.test.ts` fails if the URL is missing,
duplicated, or outside its group prefix.

### Two-resource entries

When one sidebar URL is backed by two endpoints (`/academics/academic-years` +
`/academics/academic-years/terms`), add a second sibling route
(`routes/_authenticated/<group>/<module>/<second>.tsx`) with **its own** `validateSearch`,
feature folder and `search.ts`. The tab strip is `components/crud/module-tabs.tsx`, fed by
`features/<module>/tabs.ts` (`ModuleTab[] = { label, to }`) and rendered between `PageHeading` and the
`Card` on **both** pages with `value` set to the page's own route. Do not merge the two resources into
one route: each needs its own `page`/`size`/`sort`. Reference implementation:
`features/academic-years/` + `features/terms/` (see `../30-frontend-architecture.md` §Two-resource
modules).

## 9. Verify

```bash
cd frontend
npm run dev            # visit /academics/things, exercise filter/sort/pagination, create/edit/delete
npm run lint
npm run format:check
npm run test
npm run build
npm run knip
```

Sanity-check the network tab: paths `/api/things`, `sort` values the backend accepts, no `console`
output, and a 409 duplicate rendered **inside the form** — a string `message` becomes
`form.setError('root', …)`, not a toast. Save lowercase text where the service normalises it (codes
come back upper-cased) and confirm the row shows the normalised value.

## 10. Specs

Update `../00-domain-and-scope.md` (status matrix) — and `../31-frontend-backend-sync.md` only if
you had to add a new invariant, or if the module rows into another one (that file's §G lists the four
steps: `search.ts` helper, typed `Link`, option loader for a bare id, `alsoInvalidate`).
