# 30 — Frontend architecture

Last verified: 2026-12-07

`frontend/` is a React 19 + TypeScript SPA. It is a shadcn/ui admin template with one real
feature (`features/students/`). Assume the template parts are "vendor code you may delete but not
restyle by hand".

## Stack

| Concern | Choice |
| --- | --- |
| Build | Vite 8 (`vite.config.ts`), `@vitejs/plugin-react`, `@tailwindcss/vite` |
| Language | TypeScript ~6.0, `strict`, `noUnusedLocals`, `noUnusedParameters` |
| Routing | TanStack Router 1.x, **file-based**, auto code splitting; `src/routeTree.gen.ts` is generated |
| Server state | TanStack Query 5 (no redux/RTK) |
| Tables | TanStack Table 8 (`components/data-table/*`) — the students page uses a plain `<Table>` |
| HTTP | axios, single instance in `src/api/client.ts`, `baseURL: '/api'` |
| Forms | react-hook-form 7 + zod 4 via `@hookform/resolvers/zod` |
| UI | shadcn/ui on Radix, Tailwind v4, `lucide-react` icons, `sonner` toasts, `recharts` |
| Client state | `zustand` installed (no stores yet — see folder map); React context providers in `src/context/` |
| Tests | Vitest 4 in **browser mode** (Playwright/Chromium) |

Path alias: `@/` → `frontend/src/` (declared in both `vite.config.ts` and `tsconfig.app.json`).
Always import with `@/…`; relative paths are only used inside a feature folder (`./student-form-dialog`).

## Folder map

| Folder | Purpose | Notes |
| --- | --- | --- |
| `src/api/` | axios client, types, query keys, one module per resource (`students.ts`) | The only place that knows URL paths |
| `src/features/<module>/` | Page + dialogs + zod schema for a module | `index.tsx` exports the page component |
| `src/routes/` | TanStack file routes; thin: parse search → render feature | No business logic |
| `src/components/ui/` | shadcn primitives | Generated; excluded from coverage and knip |
| `src/components/layout/` | Shell: `header`, `main`, sidebar (`data/sidebar-data.ts`), theme/config switches | |
| `src/components/data-table/` | Reusable table toolbar/pagination/column-header/faceted filter | Available, not used by `/students` |
| `src/hooks/` | `use-table-url-state`, `use-dialog-state`, `use-mobile` | URL-state helper lives here |
| `src/lib/` | `utils.ts` (`cn`), `cookies.ts`, `handle-server-error.ts`, `show-submitted-data.tsx` | Pure helpers |
| `src/context/`, `src/config/`, `src/styles/`, `src/assets/` | theme/direction/font/layout/search providers, fonts, Tailwind entry `styles/index.css` | Template infrastructure |
| `src/stores/` | zustand is installed but this folder is currently **empty** | Don't add state here unless it must outlive routing |
| `src/test-utils/` | render helpers for Vitest | Excluded from coverage |

## Routing

- File-based: a file's path **is** the URL. `src/routes/_authenticated/students/index.tsx` →
  `/students`. `_authenticated` is a layout route (`route.tsx`) with no URL segment.
- `src/routes/_authenticated/$module.tsx` is a catch-all: any unmapped single segment
  (`/schools`, `/invoices`, `/lecturers`, …) renders `ComingSoonPage`. Adding a real module means
  creating `routes/_authenticated/<module>/index.tsx`, which then takes precedence — you do not
  edit the catch-all.
- Error routes live in the pathless `(errors)` group: `401`, `403`, `404`, `500`, `503`.
  There is no auth guard today, so they are reachable only by navigation.
- Never edit `src/routeTree.gen.ts`; the Vite plugin regenerates it on `npm run dev`/`build`.
- Route files are the only place allowed to use `createFileRoute`, `Route.useSearch()` and
  `Route.useNavigate()`. They also carry
  `/* eslint-disable react-refresh/only-export-components */` because they export `Route` next to a
  component — keep that comment in new route files.

### URL as state (mandatory)

Table page/size/sort/`schoolId` are **URL search params**, not `useState`:

1. Route declares `validateSearch: normalizeSearch` which coerces and clamps every param
   (`page ≥ 0`, `size ∈ {10,20,50,100}`, `sort` must match the allow-list regex, ids must be
   positive integers) and falls back to defaults.
2. The page component receives `search` + `onSearchChange` and calls it for every interaction.
3. The route translates that into `navigate({ search: (prev) => ({ ...prev, ...next }), replace: true })`.

Consequences: deep links and back/forward work, and the `sort` regex is the frontend half of the
backend allow-list (see `31-frontend-backend-sync.md`).

## Data fetching

- One module per resource in `src/api/`, e.g. `students.ts`:
  `StudentFields` (typed from `11-resource-fields.md`), `Student = ResourceResponse<StudentFields>`,
  `StudentInput` (the `*Request` payload), `StudentListParams`, and plain `async` functions
  (`listStudents`, `getStudent`, `createStudent`, `updateStudent`, `deleteStudent`).
  Option loaders (`listSchools`, `listUsers`) live here too and map to `{ id, label }`.
- Query keys are centralised in `src/api/query-keys.ts`. List keys take the params object
  (`queryKeys.students(params)`), detail keys take the id (`queryKeys.student(id)`), and static
  option keys are constants (`queryKeys.schools`). Add a key **before** writing the `useQuery`.
- Mutations invalidate by prefix: `invalidateQueries({ queryKey: ['students'] })` (matches both the
  list and detail keys). Do not hand-roll cache updates.
- The page reads `isPending` → skeletons, `isError` → error card with `refetch()`, and always
  renders the pagination from the server's `totalPages` (never from a local guess).

## Errors

`normalizeApiError(error)` (`src/api/client.ts`) returns `{ status?, message, fieldErrors }`:

- API `message` as an object → `fieldErrors` plus the generic
  "Please correct the highlighted fields." (feed them into the form).
- API `message` as a string → that string (e.g. the `409` duplicate text).
- Non-axios error / missing body → `error.message` or a generic fallback.

Show `message` in a toast (`toast.error(...)`) and `fieldErrors` on the corresponding inputs. Never
render a raw axios error object or assume `message` exists.

## Forms

- Schema per module in `features/<module>/schema.ts` using zod, exporting
  `type XFormValues = z.infer<typeof schema>`; messages are written for humans.
- `useForm<XFormValues>({ resolver: zodResolver(schema), defaultValues })`; ids are `number` in the
  schema, so `Select`s convert `String` ↔ `Number` explicitly.
- The dialog receives option lists (`schools`, `users`) from the page's queries and is disabled until
  they resolve; the page owns the mutation (`mutateAsync`), the dialog owns only local form state.
- Create vs update is the same component with `student`/`record = null` meaning "create".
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
| knip | `npm run knip` | Reports unused files/exports/deps. `src/components/ui/**`, `src/components/layout/app-title.tsx` and `src/tanstack-table.d.ts` are ignored; if you add an export used only by a route, knip still sees it — but a new unused export will fail the gate. |

Never add a `// eslint-disable` unless the rule genuinely cannot apply (the route-file
`react-refresh` case is the established exception).

## Tests

`npm run test` = `vitest run --browser.headless` (real Chromium via Playwright; first run needs
`npm run test:browser:install`). Config lives inside `vite.config.ts` under `test`:
browser provider `playwright`, coverage excludes `components/ui`, `assets`,
`tanstack-table.d.ts`, `routeTree.gen.ts`, `test-utils`, and `routes/**`. See
`40-testing-and-quality.md` for what to cover.

