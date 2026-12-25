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
  DEFERRED: 'Deferred',
  WITHDRAWN: 'Withdrawn',
}

/**
 * `studentId`, `schoolClassId`, `academicYearId` and `studyYear` are required on
 * the backend (`@NotNull`, `studyYear @Min(1)`); the status defaults to
 * `ENROLLED` and the date to today, but the form always sends both so the user
 * sees what will be stored.
 *
 * Four rules stay on the server: the study year cannot exceed the programme
 * duration (`400`), the academic year must fall inside the class's own range
 * (`400`), the date must fall inside the academic year (`400`) and a student
 * can hold only one enrolment per academic year (`409`). All four arrive as a
 * message, so they render in the form's root slot.
 */
export const enrollmentSchema = z.object({
  studentId: z.number('Select a student').int().positive('Select a student'),
  programmeId: z
    .number('Select a programme')
    .int()
    .positive('Select a programme'),
  academicYearId: z
    .number('Select an academic year')
    .int()
    .positive('Select an academic year'),
  schoolClassId: z.number('Select a class').int().positive('Select a class'),
  studyYear: z
    .number('Study year is required')
    .int('Enter a whole number')
    .min(1, 'Study year must be at least 1'),
  enrollmentDate: z
    .string()
    .min(1, 'Enrollment date is required')
    .refine((value) => fromIsoDate(value) !== undefined, 'Enter a valid date'),
  status: z.enum(ENROLLMENT_STATUSES),
  previousEnrollmentId: z.number().int().positive().optional(),
})

export type EnrollmentFormValues = z.infer<typeof enrollmentSchema>
