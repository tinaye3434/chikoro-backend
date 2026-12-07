import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/courses` exposes no filters — only paging and sort. */
export type CourseSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `CourseController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `code` and `name`.
 */
export const COURSE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'code',
  'name',
] as const

export const COURSE_DEFAULT_SORT = 'code,asc'
export const COURSE_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/courses`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseCourseSearch(
  search: Record<string, unknown>
): CourseSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, COURSE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, COURSE_SORT_FIELDS, COURSE_DEFAULT_SORT),
  }
}
