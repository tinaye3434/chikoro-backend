import { z } from 'zod'
import { STAFF_GENDERS, STAFF_TYPES } from '@/api/staff'

/**
 * `firstName`/`lastName`/`email` are `@NotBlank`, `email` is also `@Email`,
 * `userId`/`schoolId` are `@NotNull`, `gender` is a nullable single character and
 * `type` is a required `StaffType` (D20). One user maps to at most one staff
 * member (409, root slot).
 */
export const staffSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  gender: z.enum(STAFF_GENDERS).nullable(),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  phoneNumber: z.string(),
  type: z.enum(STAFF_TYPES),
  userId: z.number('User account is required').int().positive('Select a user'),
  schoolId: z.number('School is required').int().positive('Select a school'),
})

export type StaffFormValues = z.infer<typeof staffSchema>
