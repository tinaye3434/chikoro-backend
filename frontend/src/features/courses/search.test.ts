import { describe, expect, it } from 'vitest'
import {
  COURSE_DEFAULT_PAGE_SIZE,
  COURSE_DEFAULT_SORT,
  parseCourseSearch,
} from '@/features/courses/search'

describe('parseCourseSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseCourseSearch({})).toEqual({
      page: 0,
      size: COURSE_DEFAULT_PAGE_SIZE,
      sort: COURSE_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseCourseSearch({ page: '3', size: '100', sort: 'name,desc' })
    ).toEqual({ page: 3, size: 100, sort: 'name,desc' })
  })

  it('clamps an invalid page and size', () => {
    expect(parseCourseSearch({ page: 'abc', size: 0 })).toMatchObject({
      page: 0,
      size: COURSE_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts every sortable field the controller allows', () => {
    for (const field of ['id', 'createdAt', 'updatedAt', 'code', 'name']) {
      expect(parseCourseSearch({ sort: `${field},asc` }).sort).toBe(
        `${field},asc`
      )
    }
  })

  it('falls back for fields that belong to other resources', () => {
    // `durationYears` is a programme field; `email` is a school field.
    expect(parseCourseSearch({ sort: 'durationYears,asc' }).sort).toBe(
      COURSE_DEFAULT_SORT
    )
    expect(parseCourseSearch({ sort: 'email,asc' }).sort).toBe(
      COURSE_DEFAULT_SORT
    )
    expect(parseCourseSearch({ sort: 'code,upward' }).sort).toBe(
      COURSE_DEFAULT_SORT
    )
  })
})
