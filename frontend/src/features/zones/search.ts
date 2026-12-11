import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** The zonal offices are national: `/api/zones` has no filters, only paging and sorting. */
export type ZoneSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `ZoneController.sortableFields()`: the base allow-list (`id`,
 * `createdAt`, `updatedAt`) plus `name` and `status`.
 */
export const ZONE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'status',
] as const

export const ZONE_DEFAULT_SORT = 'name,asc'
export const ZONE_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/academics/zones`. Lives here (not in the route file) so
 * the clamping rules are covered by `search.test.ts`.
 */
export function parseZoneSearch(search: Record<string, unknown>): ZoneSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ZONE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, ZONE_SORT_FIELDS, ZONE_DEFAULT_SORT),
  }
}
