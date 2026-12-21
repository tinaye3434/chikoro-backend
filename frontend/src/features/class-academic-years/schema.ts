import { z } from 'zod'

/**
 * Both ids are `@NotNull` on the backend. The class-duration rule
 * ("Academic year is outside class duration") and the one-row-per-(class,
 * academic year) rule live in `ClassAcademicYearService` (400/409), so they
 * render in the form's root slot. The study year lives on the enrolment (D23).
 */
export const classYearSchema = z.object({
  schoolClassId: z.number('Class is required').int().positive('Select a class'),
  academicYearId: z
    .number('Academic year is required')
    .int()
    .positive('Select an academic year'),
})

export type ClassYearFormValues = z.infer<typeof classYearSchema>
