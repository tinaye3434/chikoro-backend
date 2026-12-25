import { describe, expect, it } from 'vitest'
import {
  ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE,
  ATTENDANCE_SESSION_DEFAULT_SORT,
  parseAttendanceSessionSearch,
} from '@/features/attendance-sessions/search'

describe('parseAttendanceSessionSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseAttendanceSessionSearch({})).toEqual({
      page: 0,
      size: ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE,
      sort: ATTENDANCE_SESSION_DEFAULT_SORT,
      termId: undefined,
      classCourseId: undefined,
      rosterSessionId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseAttendanceSessionSearch({
        page: '1',
        size: '50',
        sort: 'sessionDate,asc',
        termId: '3',
        classCourseId: '9',
        rosterSessionId: '17',
      })
    ).toEqual({
      page: 1,
      size: 50,
      sort: 'sessionDate,asc',
      termId: 3,
      classCourseId: 9,
      rosterSessionId: 17,
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of [
      'term.name,asc',
      'classCourse.id,desc',
      'sessionDate',
    ]) {
      expect(parseAttendanceSessionSearch({ sort })).toMatchObject({
        sort: ATTENDANCE_SESSION_DEFAULT_SORT,
      })
    }
  })

  it('drops ids that are not positive integers', () => {
    expect(
      parseAttendanceSessionSearch({ termId: 'abc', classCourseId: 0 })
    ).toMatchObject({
      termId: undefined,
      classCourseId: undefined,
      rosterSessionId: undefined,
    })
  })
})
