import { z } from 'zod'
import { markField, maxMarkField } from '@/features/results/schema'

/**
 * `studentId`, `classCourseId` and `termId` are `@NotNull`; `mark` and `maxMark`
 * follow `ResultSupport`'s rule (`0 <= mark <= maxMark`, `maxMark > 0`). The
 * same code derives `status` from the pair, so the form never sends it.
 *
 * Three rules stay on the server: a student can hold only one result per
 * (offering, term) (`409`), the student must be actively `ENROLLED` in the
 * offering's class (`400`), and the cross-field mark rule (`400`). They arrive
 * as messages, so they render in the form's root slot — the local `refine` below
 * puts the mark rule there too, so both halves behave identically.
 */
export const courseworkResultSchema = z
  .object({
    studentId: z.number('Select a student').int().positive('Select a student'),
    classCourseId: z
      .number('Select an offering')
      .int()
      .positive('Select an offering'),
    termId: z.number('Select a term').int().positive('Select a term'),
    mark: markField,
    maxMark: maxMarkField,
  })
  .refine(
    (values) => values.mark <= values.maxMark,
    'Mark must be between zero and maxMark'
  )

export type CourseworkResultFormValues = z.infer<typeof courseworkResultSchema>
