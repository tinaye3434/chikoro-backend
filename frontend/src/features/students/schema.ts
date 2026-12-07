import { z } from 'zod'

export const studentSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  surname: z.string().trim().min(1, 'Surname is required'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  address: z.string(),
  phoneNumber: z.string(),
  schoolId: z.number().int().positive('School is required'),
  userId: z.number().int().positive('User is required'),
})

export type StudentFormValues = z.infer<typeof studentSchema>
