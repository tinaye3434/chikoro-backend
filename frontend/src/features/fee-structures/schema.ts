import { z } from 'zod'
import { amountField, currencyField } from '@/features/fees/schema'

/**
 * The price list is national (decision D13): a structure is `(feeType, currency)` plus an amount, so
 * there is no school. The id arrives from a `Select` and is only ever a positive integer; the amount
 * and the currency carry the shared fee rules.
 */
export const feeStructureSchema = z.object({
  feeTypeId: z.number('Select a fee type').int().positive('Select a fee type'),
  amount: amountField,
  currency: currencyField,
})

export type FeeStructureFormValues = z.infer<typeof feeStructureSchema>
