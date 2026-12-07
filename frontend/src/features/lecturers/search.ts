import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type LecturerSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

/**
 * The frontend half of `LecturerController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `firstName`, `lastName` and
 * `email`.
 */
export const LECTURER_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'firstName',
  'lastName',
  'email',
] as const

export const LECTURER_DEFAULT_SORT = 'lastName,asc'
export const LECTURER_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/lecturers`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseLecturerSearch(
  search: Record<string, unknown>
): LecturerSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, LECTURER_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      LECTURER_SORT_FIELDS,
      LECTURER_DEFAULT_SORT
    ),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
