import { z } from 'zod'
import { fromIsoDate } from '@/lib/dates'

/**
 * `name` is `@NotBlank` and `startDate`/`endDate` are `@NotNull LocalDate`s. The calendar is national
 * (decision D13), so the form no longer carries a `schoolId`. `AcademicYearService` also rejects an
 * end date before the start date, so the same rule is checked here first — it lands in the form's
 * root slot, exactly like the server 400 would.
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
  })
  .refine((values) => {
    const start = fromIsoDate(values.startDate)
    const end = fromIsoDate(values.endDate)
    return !start || !end || end >= start
  }, 'End date must be on or after the start date')

export type AcademicYearFormValues = z.infer<typeof academicYearSchema>
