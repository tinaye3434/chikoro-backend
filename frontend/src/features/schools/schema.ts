import { z } from 'zod'
import { SCHOOL_STATUSES, type SchoolStatus } from '@/api/schools'

/** UI wording for `StatusEnum`; the API values are `ACTIVE`/`INACTIVE`. */
export const SCHOOL_STATUS_LABELS: Record<SchoolStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

/**
 * `name` is `@NotBlank` and `status` `@NotNull` on the backend; `email` is
 * optional but must be a valid address when present (a blank one is allowed).
 */
export const schoolSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Enter a valid email address'
    ),
  phoneNumber: z.string(),
  address: z.string(),
  status: z.enum(SCHOOL_STATUSES),
})

export type SchoolFormValues = z.infer<typeof schoolSchema>
