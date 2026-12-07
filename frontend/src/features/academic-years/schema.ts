import { z } from 'zod'
import { fromIsoDate } from '@/lib/dates'

/**
 * `name` is `@NotBlank`, `startDate`/`endDate` are `@NotNull LocalDate`s and
 * `schoolId` is `@NotNull`. `AcademicYearService` also rejects an end date
 * before the start date, so the same rule is checked here first — it lands in
 * the form's root slot, exactly like the server 400 would.
 */
const requiredDate = (message: string) =>
  z
    .string()
    .min(1, message)
    .refine((value) => fromIsoDate(value) !== undefined, 'Enter a valid date')

export const academicYearSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    startDate: requiredDate('Start date is required'),
    endDate: requiredDate('End date is required'),
    schoolId: z.number('School is required').int().positive('Select a school'),
  })
  .refine((values) => {
    const start = fromIsoDate(values.startDate)
    const end = fromIsoDate(values.endDate)
    return !start || !end || end >= start
  }, 'End date must be on or after the start date')

export type AcademicYearFormValues = z.infer<typeof academicYearSchema>
