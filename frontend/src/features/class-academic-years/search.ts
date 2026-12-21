import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/class-academic-years` filters on `schoolId` (via the class),
 * `schoolClassId` and `academicYearId`.
 */
export type ClassYearSearch = {
  page: number
  size: number
  sort: string
  schoolClassId?: number
  academicYearId?: number
}

/**
 * The frontend half of `ClassAcademicYearController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus the dotted
 * `academicYear.startDate`.
 */
export const CLASS_YEAR_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'academicYear.startDate',
] as const

export const CLASS_YEAR_DEFAULT_SORT = 'academicYear.startDate,asc'
export const CLASS_YEAR_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/classes/class-years`. Lives here (not in the route
 * file) so the clamping rules are covered by `search.test.ts`.
 */
export function parseClassYearSearch(
  search: Record<string, unknown>
): ClassYearSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, CLASS_YEAR_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      CLASS_YEAR_SORT_FIELDS,
      CLASS_YEAR_DEFAULT_SORT
    ),
    schoolClassId: parsePositiveInt(search.schoolClassId),
    academicYearId: parsePositiveInt(search.academicYearId),
  }
}
