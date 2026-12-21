import { z } from 'zod'
import { STAFF_GENDERS, STAFF_TYPES } from '@/api/staff'

/**
 * `firstName`/`lastName`/`email` are `@NotBlank`, `email` is also `@Email`,
 * `schoolId` is the campus (taken from the session for a school office, D19),
 * `gender` is a nullable single character and `type` is a required `StaffType`
 * (D20). There is no account picker: the server provisions the person's login
 * from the two names (D22).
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
  schoolId: z.number('School is required').int().positive('Select a school'),
})

export type StaffFormValues = z.infer<typeof staffSchema>
