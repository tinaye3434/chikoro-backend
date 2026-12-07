import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/programmes` exposes no filters — only paging and sort. */
export type ProgrammeSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `ProgrammeController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `code`, `name` and
 * `durationYears`.
 */
export const PROGRAMME_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'code',
  'name',
  'durationYears',
] as const

export const PROGRAMME_DEFAULT_SORT = 'code,asc'
export const PROGRAMME_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/programmes`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseProgrammeSearch(
  search: Record<string, unknown>
): ProgrammeSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, PROGRAMME_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      PROGRAMME_SORT_FIELDS,
      PROGRAMME_DEFAULT_SORT
    ),
  }
}
