import { z } from 'zod'
import { fromIsoDate } from '@/lib/dates'

/**
 * `name` is `@NotBlank`, `termNumber` is `@NotNull @Min(1)`, the dates are
 * `@NotNull LocalDate`s and `academicYearId` is `@NotNull`.
 *
 * Two rules stay on the server: a term must fall inside its academic year
 * (`TermService`, 400) and `termNumber` must be unique per year (409). Both
 * arrive as a message, so they render in the form's root slot.
 */
const requiredDate = (message: string) =>
  z
    .string()
    .min(1, message)
    .refine((value) => fromIsoDate(value) !== undefined, 'Enter a valid date')

export const termSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    termNumber: z
      .number('Term number is required')
      .int('Enter a whole number')
      .min(1, 'Term number must be at least 1'),
    startDate: requiredDate('Start date is required'),
    endDate: requiredDate('End date is required'),
    academicYearId: z
      .number('Academic year is required')
      .int()
      .positive('Select an academic year'),
  })
  .refine((values) => {
    const start = fromIsoDate(values.startDate)
    const end = fromIsoDate(values.endDate)
    return !start || !end || end >= start
  }, 'End date must be on or after the start date')

export type TermFormValues = z.infer<typeof termSchema>
