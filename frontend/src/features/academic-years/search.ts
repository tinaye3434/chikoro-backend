import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type AcademicYearSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

/**
 * The frontend half of `AcademicYearController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `name`, `startDate` and
 * `endDate`.
 */
export const ACADEMIC_YEAR_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'name',
  'startDate',
  'endDate',
] as const

export const ACADEMIC_YEAR_DEFAULT_SORT = 'startDate,desc'
export const ACADEMIC_YEAR_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/academic-years`. Lives here (not in the route file) so
 * the clamping rules are covered by `search.test.ts`.
 */
export function parseAcademicYearSearch(
  search: Record<string, unknown>
): AcademicYearSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ACADEMIC_YEAR_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      ACADEMIC_YEAR_SORT_FIELDS,
      ACADEMIC_YEAR_DEFAULT_SORT
    ),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
