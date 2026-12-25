import {
  ENROLLMENT_STATUSES,
  type EnrollmentStatus,
} from '@/api/student-enrollments'
import {
  normalizeSort,
  parseOptionalEnum,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/student-enrollments` filters on `schoolId` (through the student),
 * `studentId`, `schoolClassId`, `academicYearId` and `status`. The page exposes
 * the last four: the student and class facets already narrow by school, so a
 * `schoolId` param would be a second way to say the same thing.
 */
export type EnrollmentSearch = {
  page: number
  size: number
  sort: string
  studentId?: number
  programmeId?: number
  academicYearId?: number
  status?: EnrollmentStatus
}

/**
 * The frontend half of `StudentEnrollmentController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `studyYear`, `enrollmentDate`
 * and `status`. Everything else (`student`, `schoolClass`, `academicYear`) is
 * unsortable because it is a join, not a column.
 */
export const ENROLLMENT_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'studyYear',
  'enrollmentDate',
  'status',
] as const

export const ENROLLMENT_DEFAULT_SORT = 'enrollmentDate,desc'
export const ENROLLMENT_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/people/enrollments`. Lives here (not in the route file)
 * so the clamping rules are covered by `search.test.ts`.
 */
export function parseEnrollmentSearch(
  search: Record<string, unknown>
): EnrollmentSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ENROLLMENT_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      ENROLLMENT_SORT_FIELDS,
      ENROLLMENT_DEFAULT_SORT
    ),
    studentId: parsePositiveInt(search.studentId),
    programmeId: parsePositiveInt(search.programmeId),
    academicYearId: parsePositiveInt(search.academicYearId),
    status: parseOptionalEnum(search.status, ENROLLMENT_STATUSES),
  }
}
