import { z } from 'zod'
import { markField, maxMarkField } from '@/features/results/schema'

/**
 * `studentId` and `classCourseId` are `@NotNull`; `mark` and `maxMark` follow
 * `ResultSupport`'s rule (`0 <= mark <= maxMark`, `maxMark > 0`). The same code
 * derives `status` from the pair, so the form never sends it.
 *
 * Three rules stay on the server: a student can hold only one annual result per
 * offering (`409`), the student must be actively `ENROLLED` in the offering's
 * class (`400`), and the cross-field mark rule (`400`). They arrive as messages,
 * so they render in the form's root slot — the local `refine` below puts the mark
 * rule there too, so both halves behave identically.
 */
export const annualExamResultSchema = z
  .object({
    studentEnrollmentId: z
      .number('Select an enrolment')
      .int()
      .positive('Select an enrolment'),
    courseId: z.number('Select a course').int().positive('Select a course'),
    mark: markField,
    maxMark: maxMarkField,
  })
  .refine(
    (values) => values.mark <= values.maxMark,
    'Mark must be between zero and maxMark'
  )

export type AnnualExamResultFormValues = z.infer<typeof annualExamResultSchema>
