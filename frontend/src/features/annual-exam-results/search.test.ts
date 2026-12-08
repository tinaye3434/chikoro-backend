import { describe, expect, it } from 'vitest'
import {
  ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE,
  ANNUAL_EXAM_RESULT_DEFAULT_SORT,
  parseAnnualExamResultSearch,
} from '@/features/annual-exam-results/search'

describe('parseAnnualExamResultSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseAnnualExamResultSearch({})).toEqual({
      page: 0,
      size: ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE,
      sort: ANNUAL_EXAM_RESULT_DEFAULT_SORT,
      studentId: undefined,
      classCourseId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseAnnualExamResultSearch({
        page: '1',
        size: '50',
        sort: 'maxMark,asc',
        studentId: '4',
        classCourseId: '9',
        status: 'FAIL',
      })
    ).toEqual({
      page: 1,
      size: 50,
      sort: 'maxMark,asc',
      studentId: 4,
      classCourseId: 9,
      status: 'FAIL',
    })
  })

  it('drops a termId, which this resource does not have', () => {
    expect(parseAnnualExamResultSearch({ termId: '3' })).toEqual({
      page: 0,
      size: ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE,
      sort: ANNUAL_EXAM_RESULT_DEFAULT_SORT,
      studentId: undefined,
      classCourseId: undefined,
      status: undefined,
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['student,desc', 'classCourse.label,asc', 'status']) {
      expect(parseAnnualExamResultSearch({ sort })).toMatchObject({
        sort: ANNUAL_EXAM_RESULT_DEFAULT_SORT,
      })
    }
  })

  it('drops ids that are not positive integers', () => {
    expect(
      parseAnnualExamResultSearch({ studentId: 'x', classCourseId: 0 })
    ).toMatchObject({ studentId: undefined, classCourseId: undefined })
  })

  it('drops an unknown status instead of defaulting it', () => {
    expect(parseAnnualExamResultSearch({ status: 'PASSED' })).toMatchObject({
      status: undefined,
    })
  })
})
