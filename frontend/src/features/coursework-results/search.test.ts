import { describe, expect, it } from 'vitest'
import {
  COURSEWORK_RESULT_DEFAULT_PAGE_SIZE,
  COURSEWORK_RESULT_DEFAULT_SORT,
  parseCourseworkResultSearch,
} from '@/features/coursework-results/search'

describe('parseCourseworkResultSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseCourseworkResultSearch({})).toEqual({
      page: 0,
      size: COURSEWORK_RESULT_DEFAULT_PAGE_SIZE,
      sort: COURSEWORK_RESULT_DEFAULT_SORT,
      studentId: undefined,
      termId: undefined,
      classCourseId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseCourseworkResultSearch({
        page: '2',
        size: '50',
        sort: 'mark,asc',
        studentId: '4',
        termId: '3',
        classCourseId: '9',
        status: 'PASS',
      })
    ).toEqual({
      page: 2,
      size: 50,
      sort: 'mark,asc',
      studentId: 4,
      termId: 3,
      classCourseId: 9,
      status: 'PASS',
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['student,asc', 'term.name,asc', 'mark']) {
      expect(parseCourseworkResultSearch({ sort })).toMatchObject({
        sort: COURSEWORK_RESULT_DEFAULT_SORT,
      })
    }
  })

  it('drops ids that are not positive integers', () => {
    expect(
      parseCourseworkResultSearch({
        studentId: 'abc',
        termId: 0,
        classCourseId: -2,
      })
    ).toMatchObject({
      studentId: undefined,
      termId: undefined,
      classCourseId: undefined,
    })
  })

  it('drops an unknown status instead of defaulting it', () => {
    expect(parseCourseworkResultSearch({ status: 'MAYBE' })).toMatchObject({
      status: undefined,
    })
    expect(parseCourseworkResultSearch({ status: 'FAIL' })).toMatchObject({
      status: 'FAIL',
    })
  })

  it('clamps an unsupported page size', () => {
    expect(parseCourseworkResultSearch({ size: '37' })).toMatchObject({
      size: COURSEWORK_RESULT_DEFAULT_PAGE_SIZE,
    })
  })
})
