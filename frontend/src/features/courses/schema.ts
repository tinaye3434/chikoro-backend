import { z } from 'zod'

/** Both columns are `@NotBlank`; there is nothing else to validate server-side. */
export const courseSchema = z.object({
  code: z.string().trim().min(1, 'Code is required'),
  name: z.string().trim().min(1, 'Name is required'),
})

export type CourseFormValues = z.infer<typeof courseSchema>
