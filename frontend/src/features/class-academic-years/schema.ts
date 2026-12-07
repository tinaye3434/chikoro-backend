import { z } from 'zod'

/**
 * `studyYear` is `@NotNull @Min(1)` and both ids are `@NotNull`. The
 * `studyYear <= durationYears` rule, the class-duration rule and the
 * one-row-per-(class, study year) rule live in `ClassAcademicYearService`
 * (400/409), so they render in the form's root slot.
 */
export const classYearSchema = z.object({
  studyYear: z
    .number('Study year is required')
    .int('Enter a whole number')
    .min(1, 'Study year must be at least 1'),
  schoolClassId: z.number('Class is required').int().positive('Select a class'),
  academicYearId: z
    .number('Academic year is required')
    .int()
    .positive('Select an academic year'),
})

export type ClassYearFormValues = z.infer<typeof classYearSchema>
