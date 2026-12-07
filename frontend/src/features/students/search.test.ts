import { describe, expect, it } from 'vitest'
import {
  parseStudentSearch,
  STUDENT_DEFAULT_PAGE_SIZE,
  STUDENT_DEFAULT_SORT,
} from '@/features/students/search'

describe('parseStudentSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseStudentSearch({})).toEqual({
      page: 0,
      size: STUDENT_DEFAULT_PAGE_SIZE,
      sort: STUDENT_DEFAULT_SORT,
      schoolId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseStudentSearch({
        page: '3',
        size: '100',
        sort: 'email,desc',
        schoolId: '2',
      })
    ).toEqual({ page: 3, size: 100, sort: 'email,desc', schoolId: 2 })
  })

  it('clamps an invalid page and size', () => {
    expect(parseStudentSearch({ page: -4, size: 30 })).toMatchObject({
      page: 0,
      size: STUDENT_DEFAULT_PAGE_SIZE,
    })
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseStudentSearch({ sort: 'password,asc' })).toMatchObject({
      sort: STUDENT_DEFAULT_SORT,
    })
    expect(parseStudentSearch({ sort: 'firstName,sideways' })).toMatchObject({
      sort: STUDENT_DEFAULT_SORT,
    })
  })

  it('drops a non-positive school filter', () => {
    expect(parseStudentSearch({ schoolId: 0 }).schoolId).toBeUndefined()
    expect(parseStudentSearch({ schoolId: 'abc' }).schoolId).toBeUndefined()
  })
})
