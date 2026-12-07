import { z } from 'zod'

/**
 * `code` and `name` are `@NotBlank`, `durationYears` is `@NotNull @Min(1)`. The
 * backend sets no upper bound, so none is invented here; the input is numeric so
 * a non-integer cannot be typed.
 */
export const programmeSchema = z.object({
  code: z.string().trim().min(1, 'Code is required'),
  name: z.string().trim().min(1, 'Name is required'),
  durationYears: z
    .number('Duration is required')
    .int('Enter a whole number of years')
    .min(1, 'Duration must be at least 1 year'),
})

export type ProgrammeFormValues = z.infer<typeof programmeSchema>
