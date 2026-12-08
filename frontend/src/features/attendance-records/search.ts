import {
  normalizeSort,
  parseOptionalBoolean,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/attendance-records` filters on `schoolId` (through the student),
 * `studentId`, `attendanceSessionId` and `status=true|false`. The URL keeps the
 * API's `status` spelling, but the parsed value is a boolean (present/absent)
 * because that is what the endpoint stores.
 */
export type AttendanceRecordSearch = {
  page: number
  size: number
  sort: string
  studentId?: number
  attendanceSessionId?: number
  status?: boolean
}

/**
 * The frontend half of `AttendanceRecordController.sortableFields()`: the base
 * allow-list plus `status`. `student` is a join, not a column.
 */
export const ATTENDANCE_RECORD_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'status',
] as const

export const ATTENDANCE_RECORD_DEFAULT_SORT = 'id,asc'
export const ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/people/attendance/records`; lives here for tests. */
export function parseAttendanceRecordSearch(
  search: Record<string, unknown>
): AttendanceRecordSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      ATTENDANCE_RECORD_SORT_FIELDS,
      ATTENDANCE_RECORD_DEFAULT_SORT
    ),
    studentId: parsePositiveInt(search.studentId),
    attendanceSessionId: parsePositiveInt(search.attendanceSessionId),
    status: parseOptionalBoolean(search.status),
  }
}
