import { describe, expect, it } from 'vitest'
import { parseBulkEnrollmentSearch } from './search'

describe('parseBulkEnrollmentSearch', () => {
  it('keeps valid shared context and discards malformed values', () => {
    expect(
      parseBulkEnrollmentSearch({
        schoolId: '2',
        academicYearId: '4',
        programmeId: '3',
        studyYear: '2',
        enrollmentDate: '2026-01-15',
      })
    ).toEqual({
      schoolId: 2,
      academicYearId: 4,
      programmeId: 3,
      studyYear: 2,
      enrollmentDate: '2026-01-15',
    })
    expect(
      parseBulkEnrollmentSearch({ schoolId: 'x', enrollmentDate: 'tomorrow' })
    ).toEqual({})
  })
})
