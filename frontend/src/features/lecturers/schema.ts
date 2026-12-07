import { z } from 'zod'
import { LECTURER_GENDERS } from '@/api/lecturers'

/**
 * `firstName`/`lastName`/`email` are `@NotBlank`, `email` is also `@Email`,
 * `userId`/`schoolId` are `@NotNull`, and `gender` is a nullable single
 * character. One user maps to at most one lecturer (409, root slot).
 */
export const lecturerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  gender: z.enum(LECTURER_GENDERS).nullable(),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  phoneNumber: z.string(),
  userId: z.number('User account is required').int().positive('Select a user'),
  schoolId: z.number('School is required').int().positive('Select a school'),
})

export type LecturerFormValues = z.infer<typeof lecturerSchema>
