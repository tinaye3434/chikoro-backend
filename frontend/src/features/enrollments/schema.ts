import { z } from 'zod'
import {
  ENROLLMENT_STATUSES,
  type EnrollmentStatus,
} from '@/api/student-enrollments'
import { fromIsoDate } from '@/lib/dates'

/** UI wording for `EnrollmentStatus`; the API values are the enum names. */
export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  ENROLLED: 'Enrolled',
  COMPLETED: 'Completed',
  WITHDRAWN: 'Withdrawn',
}

/**
 * `studentId` and `classAcademicYearId` are `@NotNull` on the backend; the
 * status defaults to `ENROLLED` and the date to today, but the form always
 * sends both so the user sees what will be stored.
 *
 * Two rules stay on the server: the date must fall inside the class year's
 * academic year (`400`) and a student can hold only one `ENROLLED` row per
 * academic year (`409`). Both arrive as a message, so they render in the form's
 * root slot.
 */
export const enrollmentSchema = z.object({
  studentId: z.number('Select a student').int().positive('Select a student'),
  classAcademicYearId: z
    .number('Select a class year')
    .int()
    .positive('Select a class year'),
  enrollmentDate: z
    .string()
    .min(1, 'Enrollment date is required')
    .refine((value) => fromIsoDate(value) !== undefined, 'Enter a valid date'),
  status: z.enum(ENROLLMENT_STATUSES),
})

export type EnrollmentFormValues = z.infer<typeof enrollmentSchema>
