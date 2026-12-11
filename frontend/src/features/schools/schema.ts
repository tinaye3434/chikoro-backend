import { z } from 'zod'
import { SCHOOL_STATUSES, type SchoolStatus } from '@/api/schools'

/** UI wording for `StatusEnum`; the API values are `ACTIVE`/`INACTIVE`. */
export const SCHOOL_STATUS_LABELS: Record<SchoolStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

/**
 * `name` is `@NotBlank` on the backend. `email` is optional but must be a valid address when
 * present (a blank one is allowed). `status` is optional on the backend — a new school is
 * created `ACTIVE` — so the form only offers it when editing.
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
  /**
   * `SchoolRequest.zoneId` — a school belongs to one zone (D12), but the field is optional
   * on the wire: `null` means "no zone named", and a zonal administrator's own zone is
   * filled in by `SchoolService`.
   */
  zoneId: z.number().int().positive('Select a zone').nullable(),
})

export type SchoolFormValues = z.infer<typeof schoolSchema>
