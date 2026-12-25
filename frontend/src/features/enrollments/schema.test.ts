import { describe, expect, it } from 'vitest'
import { enrollmentSchema } from './schema'

describe('enrollmentSchema', () => {
  it('requires a starting class and accepts a linked re-enrollment', () => {
    const valid = {
      studentId: 1,
      programmeId: 2,
      academicYearId: 3,
      schoolClassId: 4,
      studyYear: 1,
      enrollmentDate: '2026-01-15',
      status: 'ENROLLED',
      previousEnrollmentId: 10,
    }

    expect(enrollmentSchema.safeParse(valid).success).toBe(true)
    expect(
      enrollmentSchema.safeParse({ ...valid, schoolClassId: undefined }).success
    ).toBe(false)
  })
})
