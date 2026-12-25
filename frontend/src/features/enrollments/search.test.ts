import { describe, expect, it } from 'vitest'
import {
  ENROLLMENT_DEFAULT_PAGE_SIZE,
  ENROLLMENT_DEFAULT_SORT,
  parseEnrollmentSearch,
} from '@/features/enrollments/search'

describe('parseEnrollmentSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseEnrollmentSearch({})).toEqual({
      page: 0,
      size: ENROLLMENT_DEFAULT_PAGE_SIZE,
      sort: ENROLLMENT_DEFAULT_SORT,
      studentId: undefined,
      programmeId: undefined,
      academicYearId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseEnrollmentSearch({
        page: '2',
        size: '50',
        sort: 'status,asc',
        studentId: '8',
        programmeId: '4',
        academicYearId: '7',
        status: 'WITHDRAWN',
      })
    ).toEqual({
      page: 2,
      size: 50,
      sort: 'status,asc',
      studentId: 8,
      programmeId: 4,
      academicYearId: 7,
      status: 'WITHDRAWN',
    })
  })

  it('clamps an invalid page and size', () => {
    expect(parseEnrollmentSearch({ page: -3, size: 42 })).toMatchObject({
      page: 0,
      size: ENROLLMENT_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the three sortable columns', () => {
    for (const sort of [
      'studyYear,desc',
      'enrollmentDate,asc',
      'status,desc',
    ]) {
      expect(parseEnrollmentSearch({ sort }).sort).toBe(sort)
    }
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of [
      'student,asc',
      'schoolClass.name,asc',
      'enrollmentDate',
    ]) {
      expect(parseEnrollmentSearch({ sort })).toMatchObject({
        sort: ENROLLMENT_DEFAULT_SORT,
      })
    }
  })

  it('drops non-positive ids and unknown statuses', () => {
    expect(
      parseEnrollmentSearch({
        studentId: 'abc',
        programmeId: -1,
        academicYearId: 0,
        status: 'DROPPED_OUT',
      })
    ).toMatchObject({
      studentId: undefined,
      programmeId: undefined,
      academicYearId: undefined,
      status: undefined,
    })
  })
})
