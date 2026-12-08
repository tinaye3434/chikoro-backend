import { describe, expect, it } from 'vitest'
import {
  ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE,
  ATTENDANCE_RECORD_DEFAULT_SORT,
  parseAttendanceRecordSearch,
} from '@/features/attendance-records/search'

describe('parseAttendanceRecordSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseAttendanceRecordSearch({})).toEqual({
      page: 0,
      size: ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE,
      sort: ATTENDANCE_RECORD_DEFAULT_SORT,
      studentId: undefined,
      attendanceSessionId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseAttendanceRecordSearch({
        page: '2',
        size: '100',
        sort: 'status,desc',
        studentId: '5',
        attendanceSessionId: '12',
        status: 'true',
      })
    ).toEqual({
      page: 2,
      size: 100,
      sort: 'status,desc',
      studentId: 5,
      attendanceSessionId: 12,
      status: true,
    })
  })

  it('reads absent as false, not as unset', () => {
    expect(parseAttendanceRecordSearch({ status: 'false' }).status).toBe(false)
  })

  it('drops a status the backend would reject with a 400', () => {
    expect(parseAttendanceRecordSearch({ status: 'maybe' }).status).toBe(
      undefined
    )
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['student,asc', 'studentNumber,desc', 'status']) {
      expect(parseAttendanceRecordSearch({ sort })).toMatchObject({
        sort: ATTENDANCE_RECORD_DEFAULT_SORT,
      })
    }
  })
})
