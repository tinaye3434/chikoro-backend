import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/users` exposes no filters — only paging and sort. */
export type UserSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `UserController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `username`. `role` is a join, so it is
 * not sortable.
 */
export const USER_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'username',
] as const

export const USER_DEFAULT_SORT = 'username,asc'
export const USER_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/system/users-and-roles`. Lives here (not in the route
 * file) so the clamping rules are covered by `search.test.ts`.
 */
export function parseUserSearch(search: Record<string, unknown>): UserSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, USER_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, USER_SORT_FIELDS, USER_DEFAULT_SORT),
  }
}
