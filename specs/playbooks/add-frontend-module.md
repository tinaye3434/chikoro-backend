# Playbook — replace a `ComingSoonPage` with a real module

Reference material: `../30-frontend-architecture.md`, `../31-frontend-backend-sync.md`,
`../11-resource-fields.md`. Copy `features/students/` + `routes/_authenticated/students/index.tsx`,
they are the reference implementation.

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

## 2. Query keys — `frontend/src/api/query-keys.ts`

```ts
things: (params?: unknown) => ['things', params] as const,
thing: (id: number) => ['things', id] as const,
```

## 3. Zod schema — `frontend/src/features/things/schema.ts`

```ts
export const thingSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  schoolId: z.number().int().positive('School is required'),
})
export type ThingFormValues = z.infer<typeof thingSchema>
```

Mirror the backend's `@NotBlank`/`@NotNull`/`@Min`, and reuse its wording style.

## 4. Page — `frontend/src/features/things/index.tsx`

Start from `features/students/index.tsx` and strip what you do not need. Keep:

- `export type ThingSearch = { page: number; size: number; sort: string; schoolId?: number }`
- props `{ search, onSearchChange }`, no local pagination state
- `useQuery` for the list **and** for every option list (schools, users, …) used by the form
- one `saveMutation` (`create`/`update` by id) + one `deleteMutation`, both invalidating
  `['things']` and toasting via `sonner`
- `isError` branch using `normalizeApiError(...).message` + a retry button
- `isPending` skeletons, empty-state row, pagination from `result.totalPages`
- dialogs in their own files: `thing-form-dialog.tsx` (+ optionally details/delete dialogs)

Every table interaction calls `onSearchChange` — never `setState` for page/size/sort/filter.

## 5. Form dialog — `frontend/src/features/things/thing-form-dialog.tsx`

`useForm<ThingFormValues>({ resolver: zodResolver(thingSchema), defaultValues })`; reset with
`form.reset(...)` in an effect when the editing record changes; select fields map
`String(id)` ↔ `Number(value)`; call `await onSubmit(values)` inside a `try/catch` so a rejected
`mutateAsync` keeps the dialog open.

## 6. Route — `frontend/src/routes/_authenticated/things/index.tsx`

```tsx
/* eslint-disable react-refresh/only-export-components */
export const Route = createFileRoute('/_authenticated/things/')({
  validateSearch: normalizeSearch,
  component: ThingsRoute,
})
```

`normalizeSearch` must clamp exactly like the students route (`page ≥ 0`,
`size ∈ [10,20,50,100]`, ids positive) and its `sort` regex must list **the same fields as the
controller's `sortableFields()` plus `id, createdAt, updatedAt`**. Pass `search` and
`onSearchChange={(next) => navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })}`.

Do **not** touch `routes/_authenticated/$module.tsx` — the new route wins automatically.

## 7. Verify

```bash
cd frontend
npm run dev            # visit /things, exercise filter/sort/pagination, create/edit/delete
npm run lint
npm run format:check
npm run test
npm run build
npm run knip
```

Sanity-check the network tab: paths `/api/things`, `sort` values the backend accepts, no `console`
output, and a 409 duplicate rendered as a toast message.

## 8. Specs

Update `../00-domain-and-scope.md` (status matrix) — and `../31-frontend-backend-sync.md` only if
you had to add a new invariant.
