import { z } from 'zod'
import { amountField, currencyField } from '@/features/fees/schema'

/**
 * A structure is `(school, feeType, currency)` plus an amount, so all four are
 * required. The two ids arrive from `Select`s and are only ever positive
 * integers; the amount and the currency carry the shared fee rules.
 */
export const feeStructureSchema = z.object({
  schoolId: z.number('Select a school').int().positive('Select a school'),
  feeTypeId: z.number('Select a fee type').int().positive('Select a fee type'),
  amount: amountField,
  currency: currencyField,
})

export type FeeStructureFormValues = z.infer<typeof feeStructureSchema>
