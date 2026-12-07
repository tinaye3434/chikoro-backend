import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/** `/api/terms` filters on `schoolId` (through the year) and `academicYearId`. */
export type TermSearch = {
  page: number
  size: number
  sort: string
  academicYearId?: number
}

/**
 * The frontend half of `TermController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `name`, `termNumber`, `startDate` and
 * `endDate`. `academicYear.id` is filterable but not sortable.
 */
export const TERM_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'termNumber',
  'startDate',
  'endDate',
] as const

export const TERM_DEFAULT_SORT = 'termNumber,asc'
export const TERM_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/academic-years/terms`. Lives here (not in the route
 * file) so the clamping rules are covered by `search.test.ts`.
 */
export function parseTermSearch(search: Record<string, unknown>): TermSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, TERM_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, TERM_SORT_FIELDS, TERM_DEFAULT_SORT),
    academicYearId: parsePositiveInt(search.academicYearId),
  }
}
