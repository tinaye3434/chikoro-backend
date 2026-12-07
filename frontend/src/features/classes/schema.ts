import { z } from 'zod'

/**
 * `name` is `@NotBlank` and the four ids are `@NotNull`. Two rules stay on the
 * server (`SchoolClassService`, both 400, so they render in the form's root
 * slot): a start/end year from another school, and an end year that precedes the
 * start year.
 */
export const classSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  schoolId: z.number('School is required').int().positive('Select a school'),
  programmeId: z
    .number('Programme is required')
    .int()
    .positive('Select a programme'),
  startAcademicYearId: z
    .number('Start academic year is required')
    .int()
    .positive('Select the start academic year'),
  endAcademicYearId: z
    .number('End academic year is required')
    .int()
    .positive('Select the end academic year'),
})

export type ClassFormValues = z.infer<typeof classSchema>
