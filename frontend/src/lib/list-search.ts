/**
 * Helpers shared by every route's `validateSearch` so the URL contract from
 * `specs/10-api-contract.md` (0-based `page`, `size` from a fixed set,
 * `field,asc|desc` sort) is implemented once instead of per route.
 */

const PAGE_SIZES = [10, 20, 50, 100] as const

export type SortState = { id: string; desc: boolean }

const SORT_PATTERN =
  /^([A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)*),(asc|desc)$/

/** `page` is 0-based; anything non-integer or negative falls back to the first page. */
export function parsePage(raw: unknown): number {
  const value = typeof raw === 'number' ? raw : Number(raw)
  return Number.isInteger(value) && value >= 0 ? value : 0
}

/** `size` must be one of `PAGE_SIZES`; the backend clamps to 1..100 as well. */
export function parsePageSize(raw: unknown, fallback = 20): number {
  const value = typeof raw === 'number' ? raw : Number(raw)
  return (PAGE_SIZES as readonly number[]).includes(value) ? value : fallback
}

/** Optional positive id filter (`schoolId`, `classId`, …); anything else is absent. */
export function parsePositiveInt(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined
  const value = typeof raw === 'number' ? raw : Number(raw)
  return Number.isInteger(value) && value > 0 ? value : undefined
}

export function parseEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback
}

/**
 * Optional enum filter (`?status=ENROLLED`): a value outside the allow-list is
 * dropped rather than replaced, so "unset" stays unset instead of hitting a
 * default the backend does not have.
 */
export function parseOptionalEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[]
): T | undefined {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : undefined
}

/**
 * Optional boolean filter (`?status=true`, meaning "present" on
 * `/api/attendance-records`). Only `true`/`false` survive: the backend answers
 * anything else with `400 "Status must be true or false"` instead of ignoring
 * it, so a bad value has to become "unset" here rather than reaching the API.
 */
export function parseOptionalBoolean(raw: unknown): boolean | undefined {
  if (raw === true || raw === 'true') return true
  if (raw === false || raw === 'false') return false
  return undefined
}

/**
 * The frontend half of the backend allow-list: only `field,asc|desc` with a
 * field the controller exposes survives, otherwise the resource default wins.
 * `field` may be dotted (`course.name`) — the backend allow-lists those keys
 * and `BaseCrudController.parseSort` passes them straight to JPA.
 */
export function normalizeSort(
  raw: unknown,
  allowedFields: readonly string[],
  fallback: string
): string {
  if (typeof raw !== 'string') return fallback
  const match = SORT_PATTERN.exec(raw)
  if (!match) return fallback
  const [, field] = match
  return field && allowedFields.includes(field) ? raw : fallback
}

/** URL `sort` → TanStack Table `SortingState` (always zero or one entry). */
export function sortStateFromSort(
  sort: string,
  allowedFields: readonly string[],
  fallback: string
): SortState[] {
  const match = SORT_PATTERN.exec(normalizeSort(sort, allowedFields, fallback))
  if (!match) return []
  const [, field, direction] = match
  if (!field || !direction) return []
  return [{ id: field, desc: direction === 'desc' }]
}

/** TanStack Table `SortingState` → URL `sort`, ignoring non-sortable columns. */
export function sortFromSortingState(
  state: readonly SortState[],
  allowedFields: readonly string[],
  fallback: string
): string {
  const first = state.find((entry) => allowedFields.includes(entry.id))
  return first ? `${first.id},${first.desc ? 'desc' : 'asc'}` : fallback
}
