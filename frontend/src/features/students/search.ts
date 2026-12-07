import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type StudentSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

/**
 * The frontend half of `StudentController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus the four student fields.
 */
export const STUDENT_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'firstName',
  'surname',
  'email',
  'studentNumber',
] as const

export const STUDENT_DEFAULT_SORT = 'studentNumber,asc'
export const STUDENT_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/students`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseStudentSearch(
  search: Record<string, unknown>
): StudentSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, STUDENT_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, STUDENT_SORT_FIELDS, STUDENT_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
