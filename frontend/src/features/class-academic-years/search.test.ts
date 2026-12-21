import { describe, expect, it } from 'vitest'
import {
  CLASS_YEAR_DEFAULT_PAGE_SIZE,
  CLASS_YEAR_DEFAULT_SORT,
  parseClassYearSearch,
} from '@/features/class-academic-years/search'

describe('parseClassYearSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseClassYearSearch({})).toEqual({
      page: 0,
      size: CLASS_YEAR_DEFAULT_PAGE_SIZE,
      sort: CLASS_YEAR_DEFAULT_SORT,
      schoolClassId: undefined,
      academicYearId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseClassYearSearch({
        page: '2',
        size: '50',
        sort: 'academicYear.startDate,desc',
        schoolClassId: '6',
        academicYearId: '9',
      })
    ).toEqual({
      page: 2,
      size: 50,
      sort: 'academicYear.startDate,desc',
      schoolClassId: 6,
      academicYearId: 9,
    })
  })

  it('clamps an invalid page and size', () => {
    expect(parseClassYearSearch({ page: -5, size: 15 })).toMatchObject({
      page: 0,
      size: CLASS_YEAR_DEFAULT_PAGE_SIZE,
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of [
      'schoolClass,asc',
      'studyYear,asc',
      'academicYear,up',
    ]) {
      expect(parseClassYearSearch({ sort })).toMatchObject({
        sort: CLASS_YEAR_DEFAULT_SORT,
      })
    }
  })

  it('drops non-positive id filters', () => {
    expect(
      parseClassYearSearch({ schoolClassId: 0, academicYearId: 'abc' })
    ).toMatchObject({ schoolClassId: undefined, academicYearId: undefined })
  })
})
