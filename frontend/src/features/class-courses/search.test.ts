import { describe, expect, it } from 'vitest'
import {
  CLASS_COURSE_DEFAULT_PAGE_SIZE,
  CLASS_COURSE_DEFAULT_SORT,
  parseClassCourseSearch,
} from '@/features/class-courses/search'

describe('parseClassCourseSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseClassCourseSearch({})).toEqual({
      page: 0,
      size: CLASS_COURSE_DEFAULT_PAGE_SIZE,
      sort: CLASS_COURSE_DEFAULT_SORT,
      classAcademicYearId: undefined,
      courseId: undefined,
      lecturerId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseClassCourseSearch({
        page: '1',
        size: '50',
        sort: 'lecturer.lastName,desc',
        classAcademicYearId: '4',
        courseId: '9',
        lecturerId: '2',
      })
    ).toEqual({
      page: 1,
      size: 50,
      sort: 'lecturer.lastName,desc',
      classAcademicYearId: 4,
      courseId: 9,
      lecturerId: 2,
    })
  })

  it('clamps an invalid page and size', () => {
    expect(parseClassCourseSearch({ page: 'x', size: 42 })).toMatchObject({
      page: 0,
      size: CLASS_COURSE_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the three dotted sort keys', () => {
    for (const sort of [
      'course.name,asc',
      'lecturer.lastName,asc',
      'classAcademicYear.schoolClass.name,desc',
    ]) {
      expect(parseClassCourseSearch({ sort }).sort).toBe(sort)
    }
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseClassCourseSearch({ sort: 'course,asc' })).toMatchObject({
      sort: CLASS_COURSE_DEFAULT_SORT,
    })
    expect(parseClassCourseSearch({ sort: 'course.code,asc' })).toMatchObject({
      sort: CLASS_COURSE_DEFAULT_SORT,
    })
  })

  it('drops non-positive id filters', () => {
    expect(
      parseClassCourseSearch({
        classAcademicYearId: 0,
        courseId: 'abc',
        lecturerId: -1,
      })
    ).toMatchObject({
      classAcademicYearId: undefined,
      courseId: undefined,
      lecturerId: undefined,
    })
  })
})
