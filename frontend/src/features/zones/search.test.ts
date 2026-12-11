import { describe, expect, it } from 'vitest'
import {
  ZONE_DEFAULT_PAGE_SIZE,
  ZONE_DEFAULT_SORT,
  parseZoneSearch,
} from '@/features/zones/search'

describe('parseZoneSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseZoneSearch({})).toEqual({
      page: 0,
      size: ZONE_DEFAULT_PAGE_SIZE,
      sort: ZONE_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseZoneSearch({ page: '2', size: '50', sort: 'status,desc' })
    ).toEqual({ page: 2, size: 50, sort: 'status,desc' })
  })

  it('clamps an invalid page and size', () => {
    expect(parseZoneSearch({ page: -1, size: 500 })).toMatchObject({
      page: 0,
      size: ZONE_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the two extra sortable fields', () => {
    expect(parseZoneSearch({ sort: 'name,desc' }).sort).toBe('name,desc')
    expect(parseZoneSearch({ sort: 'status,asc' }).sort).toBe('status,asc')
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseZoneSearch({ sort: 'email,asc' })).toMatchObject({
      sort: ZONE_DEFAULT_SORT,
    })
    expect(parseZoneSearch({ sort: 'name,sideways' })).toMatchObject({
      sort: ZONE_DEFAULT_SORT,
    })
  })

  it('drops a school filter, which a zone does not have', () => {
    expect(parseZoneSearch({ schoolId: '4' })).toEqual({
      page: 0,
      size: ZONE_DEFAULT_PAGE_SIZE,
      sort: ZONE_DEFAULT_SORT,
    })
  })
})
