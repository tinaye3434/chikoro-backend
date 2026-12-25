import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/class-courses` filters on `schoolId` (via the class),
 * `schoolClassId`, `courseId` and `lecturerId`.
 */
export type ClassCourseSearch = {
  page: number
  size: number
  sort: string
  schoolClassId?: number
  termId?: number
  courseId?: number
  lecturerId?: number
}

/**
 * The frontend half of `ClassCourseController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus three **dotted** keys that
 * sort on the related resource.
 */
export const CLASS_COURSE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'course.name',
  'lecturer.lastName',
  'schoolClass.name',
] as const

export const CLASS_COURSE_DEFAULT_SORT = 'course.name,asc'
export const CLASS_COURSE_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/courses/offerings`. Lives here (not in the route file)
 * so the clamping rules are covered by `search.test.ts`.
 */
export function parseClassCourseSearch(
  search: Record<string, unknown>
): ClassCourseSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, CLASS_COURSE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      CLASS_COURSE_SORT_FIELDS,
      CLASS_COURSE_DEFAULT_SORT
    ),
    schoolClassId: parsePositiveInt(search.schoolClassId),
    termId: parsePositiveInt(search.termId),
    courseId: parsePositiveInt(search.courseId),
    lecturerId: parsePositiveInt(search.lecturerId),
  }
}
