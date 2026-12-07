import { describe, expect, it } from 'vitest'
import {
  ACADEMIC_YEAR_DEFAULT_PAGE_SIZE,
  ACADEMIC_YEAR_DEFAULT_SORT,
  parseAcademicYearSearch,
} from '@/features/academic-years/search'

describe('parseAcademicYearSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseAcademicYearSearch({})).toEqual({
      page: 0,
      size: ACADEMIC_YEAR_DEFAULT_PAGE_SIZE,
      sort: ACADEMIC_YEAR_DEFAULT_SORT,
      schoolId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseAcademicYearSearch({
        page: '1',
        size: '50',
        sort: 'name,asc',
        schoolId: '4',
      })
    ).toEqual({ page: 1, size: 50, sort: 'name,asc', schoolId: 4 })
  })

  it('clamps an invalid page and size', () => {
    expect(parseAcademicYearSearch({ page: -2, size: 30 })).toMatchObject({
      page: 0,
      size: ACADEMIC_YEAR_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the three extra sortable fields', () => {
    expect(parseAcademicYearSearch({ sort: 'startDate,asc' }).sort).toBe(
      'startDate,asc'
    )
    expect(parseAcademicYearSearch({ sort: 'endDate,desc' }).sort).toBe(
      'endDate,desc'
    )
    expect(parseAcademicYearSearch({ sort: 'name,desc' }).sort).toBe(
      'name,desc'
    )
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseAcademicYearSearch({ sort: 'password,asc' })).toMatchObject({
      sort: ACADEMIC_YEAR_DEFAULT_SORT,
    })
    expect(
      parseAcademicYearSearch({ sort: 'startDate,sideways' })
    ).toMatchObject({ sort: ACADEMIC_YEAR_DEFAULT_SORT })
  })

  it('drops a non-positive school filter', () => {
    expect(parseAcademicYearSearch({ schoolId: 0 }).schoolId).toBeUndefined()
    expect(
      parseAcademicYearSearch({ schoolId: 'abc' }).schoolId
    ).toBeUndefined()
  })
})
