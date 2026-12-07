import { describe, expect, it } from 'vitest'
import {
  LECTURER_DEFAULT_PAGE_SIZE,
  LECTURER_DEFAULT_SORT,
  parseLecturerSearch,
} from '@/features/lecturers/search'

describe('parseLecturerSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseLecturerSearch({})).toEqual({
      page: 0,
      size: LECTURER_DEFAULT_PAGE_SIZE,
      sort: LECTURER_DEFAULT_SORT,
      schoolId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseLecturerSearch({
        page: '3',
        size: '100',
        sort: 'firstName,asc',
        schoolId: '8',
      })
    ).toEqual({ page: 3, size: 100, sort: 'firstName,asc', schoolId: 8 })
  })

  it('clamps an invalid page and size', () => {
    expect(parseLecturerSearch({ page: '0x', size: 20.5 })).toMatchObject({
      page: 0,
      size: LECTURER_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the three extra sortable fields', () => {
    for (const sort of ['firstName,desc', 'lastName,asc', 'email,desc']) {
      expect(parseLecturerSearch({ sort }).sort).toBe(sort)
    }
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseLecturerSearch({ sort: 'gender,asc' })).toMatchObject({
      sort: LECTURER_DEFAULT_SORT,
    })
    expect(parseLecturerSearch({ sort: 'lastName,down' })).toMatchObject({
      sort: LECTURER_DEFAULT_SORT,
    })
  })

  it('drops a non-positive school filter', () => {
    expect(parseLecturerSearch({ schoolId: 0 }).schoolId).toBeUndefined()
    expect(parseLecturerSearch({ schoolId: 'abc' }).schoolId).toBeUndefined()
  })
})
