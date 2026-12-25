import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/attendance-sessions` filters on `schoolId` (through the class),
 * `termId` and `classCourseId`. The page exposes the last two: a term already
 * pins one academic year and a class course already pins one class, so a
 * `schoolId` param would only repeat them.
 */
export type AttendanceSessionSearch = {
  page: number
  size: number
  sort: string
  termId?: number
  classCourseId?: number
  rosterSessionId?: number
}

/**
 * The frontend half of `AttendanceSessionController.sortableFields()`: the base
 * allow-list plus `sessionDate`. `classCourse` and `term` are joins, not
 * columns, so they cannot be sorted on.
 */
export const ATTENDANCE_SESSION_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'sessionDate',
] as const

export const ATTENDANCE_SESSION_DEFAULT_SORT = 'sessionDate,desc'
export const ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/people/attendance`; lives here so tests can reach it. */
export function parseAttendanceSessionSearch(
  search: Record<string, unknown>
): AttendanceSessionSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      ATTENDANCE_SESSION_SORT_FIELDS,
      ATTENDANCE_SESSION_DEFAULT_SORT
    ),
    termId: parsePositiveInt(search.termId),
    classCourseId: parsePositiveInt(search.classCourseId),
    rosterSessionId: parsePositiveInt(search.rosterSessionId),
  }
}
