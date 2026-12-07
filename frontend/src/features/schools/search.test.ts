import { describe, expect, it } from 'vitest'
import {
  parseSchoolSearch,
  SCHOOL_DEFAULT_PAGE_SIZE,
  SCHOOL_DEFAULT_SORT,
} from '@/features/schools/search'

describe('parseSchoolSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseSchoolSearch({})).toEqual({
      page: 0,
      size: SCHOOL_DEFAULT_PAGE_SIZE,
      sort: SCHOOL_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseSchoolSearch({ page: '2', size: '50', sort: 'status,desc' })
    ).toEqual({ page: 2, size: 50, sort: 'status,desc' })
  })

  it('clamps an invalid page and size', () => {
    expect(parseSchoolSearch({ page: -1, size: 30 })).toMatchObject({
      page: 0,
      size: SCHOOL_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the two extra sortable fields', () => {
    expect(parseSchoolSearch({ sort: 'name,desc' }).sort).toBe('name,desc')
    expect(parseSchoolSearch({ sort: 'createdAt,asc' }).sort).toBe(
      'createdAt,asc'
    )
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseSchoolSearch({ sort: 'email,asc' })).toMatchObject({
      sort: SCHOOL_DEFAULT_SORT,
    })
    expect(parseSchoolSearch({ sort: 'name,sideways' })).toMatchObject({
      sort: SCHOOL_DEFAULT_SORT,
    })
  })
})
