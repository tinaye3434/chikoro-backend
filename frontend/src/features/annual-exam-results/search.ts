import { RESULT_STATUSES, type ResultStatus } from '@/api/result-status'
import {
  normalizeSort,
  parseOptionalEnum,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/annual-exam-results` filters on `schoolId` (through the student),
 * `studentId`, `classCourseId` and `status`. The page exposes the last three: an
 * offering already pins one class, so a `schoolId` param would only repeat it.
 * There is no `termId` — an annual exam covers the whole academic year.
 */
export type AnnualExamResultSearch = {
  page: number
  size: number
  sort: string
  studentEnrollmentId?: number
  courseId?: number
  status?: ResultStatus
}

/**
 * The frontend half of `AnnualExamResultController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `mark`, `maxMark` and
 * `status`. `student` and `classCourse` are joins, not columns, so they cannot
 * be sorted on.
 */
export const ANNUAL_EXAM_RESULT_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'mark',
  'maxMark',
  'status',
] as const

/** Highest mark first: the question this screen answers is "who scored what". */
export const ANNUAL_EXAM_RESULT_DEFAULT_SORT = 'mark,desc'
export const ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/people/results/annual-exams`; tested from here. */
export function parseAnnualExamResultSearch(
  search: Record<string, unknown>
): AnnualExamResultSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      ANNUAL_EXAM_RESULT_SORT_FIELDS,
      ANNUAL_EXAM_RESULT_DEFAULT_SORT
    ),
    studentEnrollmentId: parsePositiveInt(search.studentEnrollmentId),
    courseId: parsePositiveInt(search.courseId),
    status: parseOptionalEnum(search.status, RESULT_STATUSES),
  }
}
