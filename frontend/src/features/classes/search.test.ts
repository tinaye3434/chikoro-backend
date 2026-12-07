import { describe, expect, it } from 'vitest'
import {
  CLASS_DEFAULT_PAGE_SIZE,
  CLASS_DEFAULT_SORT,
  parseClassSearch,
} from '@/features/classes/search'

describe('parseClassSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseClassSearch({})).toEqual({
      page: 0,
      size: CLASS_DEFAULT_PAGE_SIZE,
      sort: CLASS_DEFAULT_SORT,
      schoolId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseClassSearch({
        page: '1',
        size: '10',
        sort: 'name,desc',
        schoolId: 3,
      })
    ).toEqual({ page: 1, size: 10, sort: 'name,desc', schoolId: 3 })
  })

  it('clamps an invalid page and size', () => {
    expect(parseClassSearch({ page: 'x', size: 25 })).toMatchObject({
      page: 0,
      size: CLASS_DEFAULT_PAGE_SIZE,
    })
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseClassSearch({ sort: 'programme,asc' })).toMatchObject({
      sort: CLASS_DEFAULT_SORT,
    })
    expect(parseClassSearch({ sort: 'name,sideways' })).toMatchObject({
      sort: CLASS_DEFAULT_SORT,
    })
  })

  it('drops a non-positive school filter', () => {
    expect(parseClassSearch({ schoolId: -3 }).schoolId).toBeUndefined()
    expect(parseClassSearch({ schoolId: 'abc' }).schoolId).toBeUndefined()
  })
})
