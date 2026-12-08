import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/roles` exposes no filters — only paging and sort. */
export type RoleSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `RoleController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `name`.
 */
export const ROLE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
] as const

export const ROLE_DEFAULT_SORT = 'name,asc'
export const ROLE_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/system/users-and-roles/roles`. Lives here (not in the
 * route file) so the clamping rules are covered by `search.test.ts`.
 */
export function parseRoleSearch(search: Record<string, unknown>): RoleSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ROLE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, ROLE_SORT_FIELDS, ROLE_DEFAULT_SORT),
  }
}
