import { z } from 'zod'
import { fromIsoDate } from '@/lib/dates'

/**
 * `classCourseId` and `termId` are `@NotNull` on the backend. Two rules stay on
 * the server and arrive as messages, so they render in the form's root slot: the
 * date must fall inside the term (`400`) and the term must belong to the same
 * academic year as the offering (`400`).
 */
export const attendanceSessionSchema = z.object({
  classCourseId: z
    .number('Select an offering')
    .int()
    .positive('Select an offering'),
  termId: z.number('Select a term').int().positive('Select a term'),
  sessionDate: z
    .string()
    .min(1, 'Session date is required')
    .refine((value) => fromIsoDate(value) !== undefined, 'Enter a valid date'),
})

export type AttendanceSessionFormValues = z.infer<
  typeof attendanceSessionSchema
>
