import { z } from 'zod'

/**
 * The API field is `status` but it is a boolean: `true` means the student was
 * present. `attendanceSessionId` and `studentId` are `@NotNull` on the backend;
 * a duplicate (session, student) pair is a `409` and a student who is not
 * actively `ENROLLED` in that class for the term's academic year is a `400` —
 * both arrive as messages.
 */
export const attendanceRecordSchema = z.object({
  attendanceSessionId: z
    .number('Select a session')
    .int()
    .positive('Select a session'),
  studentId: z.number('Select a student').int().positive('Select a student'),
  status: z.boolean(),
})

export type AttendanceRecordFormValues = z.infer<typeof attendanceRecordSchema>

/** One wording for the boolean in tables, facets, dialogs and toasts. */
export function presentLabel(present: boolean): string {
  return present ? 'Present' : 'Absent'
}
