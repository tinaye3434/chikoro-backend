import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type ClassSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

/**
 * The frontend half of `SchoolClassController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `name`.
 */
export const CLASS_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
] as const

export const CLASS_DEFAULT_SORT = 'name,asc'
export const CLASS_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/classes`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseClassSearch(search: Record<string, unknown>): ClassSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, CLASS_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, CLASS_SORT_FIELDS, CLASS_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
