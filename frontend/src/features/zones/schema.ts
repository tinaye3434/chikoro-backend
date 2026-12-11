import { z } from 'zod'
import { ZONE_STATUSES, type ZoneStatus } from '@/api/zones'

/** UI wording for `StatusEnum`; the API values are `ACTIVE`/`INACTIVE`. */
export const ZONE_STATUS_LABELS: Record<ZoneStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

/**
 * `name` is `@NotBlank` on the backend. `email` is optional but must be a valid
 * address when present (a blank one is allowed). `status` is optional on the
 * backend — a new zone is created `ACTIVE` — so the form only offers it when
 * editing.
 */
export const zoneSchema = z.object({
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
  status: z.enum(ZONE_STATUSES),
})

export type ZoneFormValues = z.infer<typeof zoneSchema>
