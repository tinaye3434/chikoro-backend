import { RESULT_STATUSES, type ResultStatus } from '@/api/result-status'
import {
  normalizeSort,
  parseOptionalEnum,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/coursework-results` filters on `schoolId` (through the student),
 * `studentId`, `termId`, `classCourseId` and `status`. The page exposes four of
 * them: a term already pins one academic year and an offering already pins one
 * class, so a `schoolId` param would only repeat them.
 */
export type CourseworkResultSearch = {
  page: number
  size: number
  sort: string
  studentId?: number
  termId?: number
  classCourseId?: number
  status?: ResultStatus
}

/**
 * The frontend half of `CourseworkResultController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `mark`, `maxMark` and
 * `status`. `student`, `classCourse` and `term` are joins, not columns, so they
 * cannot be sorted on.
 */
export const COURSEWORK_RESULT_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'mark',
  'maxMark',
  'status',
] as const

/** Highest mark first: the question this screen answers is "who scored what". */
export const COURSEWORK_RESULT_DEFAULT_SORT = 'mark,desc'
export const COURSEWORK_RESULT_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/people/results`; lives here so tests can reach it. */
export function parseCourseworkResultSearch(
  search: Record<string, unknown>
): CourseworkResultSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, COURSEWORK_RESULT_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      COURSEWORK_RESULT_SORT_FIELDS,
      COURSEWORK_RESULT_DEFAULT_SORT
    ),
    studentId: parsePositiveInt(search.studentId),
    termId: parsePositiveInt(search.termId),
    classCourseId: parsePositiveInt(search.classCourseId),
    status: parseOptionalEnum(search.status, RESULT_STATUSES),
  }
}
