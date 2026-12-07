import { z } from 'zod'

/**
 * All three ids are `@NotNull`. `ClassCourseService` also rejects a lecturer from
 * another school (400) and a second offering of the same course in the same class
 * year (409), so both render in the form's root slot.
 */
export const classCourseSchema = z.object({
  classAcademicYearId: z
    .number('Class year is required')
    .int()
    .positive('Select a class year'),
  courseId: z.number('Course is required').int().positive('Select a course'),
  lecturerId: z
    .number('Lecturer is required')
    .int()
    .positive('Select a lecturer'),
})

export type ClassCourseFormValues = z.infer<typeof classCourseSchema>
