import { describe, expect, it } from 'vitest'
import {
  parseTermSearch,
  TERM_DEFAULT_PAGE_SIZE,
  TERM_DEFAULT_SORT,
} from '@/features/terms/search'

describe('parseTermSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseTermSearch({})).toEqual({
      page: 0,
      size: TERM_DEFAULT_PAGE_SIZE,
      sort: TERM_DEFAULT_SORT,
      academicYearId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseTermSearch({
        page: '2',
        size: '10',
        sort: 'startDate,asc',
        academicYearId: '7',
      })
    ).toEqual({ page: 2, size: 10, sort: 'startDate,asc', academicYearId: 7 })
  })

  it('clamps an invalid page and size', () => {
    expect(parseTermSearch({ page: 'last', size: 42 })).toMatchObject({
      page: 0,
      size: TERM_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the four extra sortable fields', () => {
    for (const sort of [
      'name,asc',
      'termNumber,desc',
      'startDate,desc',
      'endDate,asc',
    ]) {
      expect(parseTermSearch({ sort }).sort).toBe(sort)
    }
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseTermSearch({ sort: 'academicYear.id,asc' })).toMatchObject({
      sort: TERM_DEFAULT_SORT,
    })
    expect(parseTermSearch({ sort: 'termNumber,sideways' })).toMatchObject({
      sort: TERM_DEFAULT_SORT,
    })
  })

  it('drops a non-positive academic year filter', () => {
    expect(
      parseTermSearch({ academicYearId: -1 }).academicYearId
    ).toBeUndefined()
    expect(
      parseTermSearch({ academicYearId: 'abc' }).academicYearId
    ).toBeUndefined()
  })
})
