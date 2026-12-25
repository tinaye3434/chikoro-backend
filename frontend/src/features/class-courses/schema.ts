import { z } from 'zod'

/**
 * All three ids are `@NotNull`. `ClassCourseService` also rejects a lecturer from
 * another school (400) and a second offering of the same course in the same class
 * (409, D24), so both render in the form's root slot.
 */
export const classCourseSchema = z.object({
  schoolClassId: z.number('Class is required').int().positive('Select a class'),
  termId: z.number('Term is required').int().positive('Select a term'),
  courseId: z.number('Course is required').int().positive('Select a course'),
  lecturerId: z
    .number('Lecturer is required')
    .int()
    .positive('Select a lecturer'),
})

export type ClassCourseFormValues = z.infer<typeof classCourseSchema>
