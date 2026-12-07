import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/schools` exposes no filters — only paging and sort. */
export type SchoolSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `SchoolController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `name` and `status`.
 */
export const SCHOOL_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'status',
] as const

export const SCHOOL_DEFAULT_SORT = 'name,asc'
export const SCHOOL_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/schools`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseSchoolSearch(
  search: Record<string, unknown>
): SchoolSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, SCHOOL_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, SCHOOL_SORT_FIELDS, SCHOOL_DEFAULT_SORT),
  }
}
