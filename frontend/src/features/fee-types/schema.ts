import { z } from 'zod'

/**
 * `code` and `name` are both `@NotBlank` and the backend sets no upper bound, so
 * none is invented here. `code` is normalised server-side
 * (`trim().toUpperCase()`), which is why the form does not transform it — what
 * comes back from a save is the authoritative value.
 */
export const feeTypeSchema = z.object({
  code: z.string().trim().min(1, 'Code is required'),
  name: z.string().trim().min(1, 'Name is required'),
})

export type FeeTypeFormValues = z.infer<typeof feeTypeSchema>
