import { z } from 'zod'

/**
 * `name` is `@NotBlank`; school is a required reference.
 */
export const classSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  schoolId: z.number('School is required').int().positive('Select a school'),
})

export type ClassFormValues = z.infer<typeof classSchema>
