import { describe, expect, it } from 'vitest'
import {
  STAFF_DEFAULT_PAGE_SIZE,
  STAFF_DEFAULT_SORT,
  parseStaffSearch,
} from '@/features/staff/search'

describe('parseStaffSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseStaffSearch({})).toEqual({
      page: 0,
      size: STAFF_DEFAULT_PAGE_SIZE,
      sort: STAFF_DEFAULT_SORT,
      schoolId: undefined,
      staffType: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseStaffSearch({
        page: '3',
        size: '100',
        sort: 'firstName,asc',
        schoolId: '8',
        staffType: 'ADMINISTRATOR',
      })
    ).toEqual({
      page: 3,
      size: 100,
      sort: 'firstName,asc',
      schoolId: 8,
      staffType: 'ADMINISTRATOR',
    })
  })

  it('clamps an invalid page and size', () => {
    expect(parseStaffSearch({ page: '0x', size: 20.5 })).toMatchObject({
      page: 0,
      size: STAFF_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the four extra sortable fields', () => {
    for (const sort of [
      'firstName,desc',
      'lastName,asc',
      'email,desc',
      'type,asc',
    ]) {
      expect(parseStaffSearch({ sort }).sort).toBe(sort)
    }
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseStaffSearch({ sort: 'gender,asc' })).toMatchObject({
      sort: STAFF_DEFAULT_SORT,
    })
    expect(parseStaffSearch({ sort: 'lastName,down' })).toMatchObject({
      sort: STAFF_DEFAULT_SORT,
    })
  })

  it('drops a non-positive school filter', () => {
    expect(parseStaffSearch({ schoolId: 0 }).schoolId).toBeUndefined()
    expect(parseStaffSearch({ schoolId: 'abc' }).schoolId).toBeUndefined()
  })

  it('drops a staff type the backend would answer with a 400', () => {
    expect(parseStaffSearch({ staffType: 'TEACHER' }).staffType).toBeUndefined()
    expect(
      parseStaffSearch({ staffType: 'lecturer' }).staffType
    ).toBeUndefined()
    expect(parseStaffSearch({ staffType: 4 }).staffType).toBeUndefined()
    expect(parseStaffSearch({ staffType: 'LECTURER' }).staffType).toBe(
      'LECTURER'
    )
  })
})
