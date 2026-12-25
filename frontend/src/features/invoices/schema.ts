import { z } from 'zod'
import { CURRENCIES } from '@/api/currency'
import type { InvoiceStatus } from '@/api/invoice-status'
import { amountField } from '@/features/fees/schema'

/** UI wording for `InvoiceStatus`; the API values are the enum names. */
export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Partly paid',
  PAID: 'Paid',
}

export const invoiceQuantityField = z
  .number('Enter a whole-number quantity')
  .int('Quantity must be a whole number')
  .min(1, 'Quantity must be at least 1')
  .max(2147483647, 'Quantity is too large')

/**
 * One billable line of an invoice. `InvoiceItemRequest` repeats the fee rules for
 * `amount` (`@DecimalMin(value = "0", inclusive = false)`), so the shared
 * `amountField` is reused rather than copied with a second message.
 */
export const invoiceItemSchema = z.object({
  feeTypeId: z.number('Select a fee type').int().positive('Select a fee type'),
  quantity: invoiceQuantityField,
  amount: amountField.refine(
    (price) => unitPriceInCents(price) > 0,
    'Unit price must round to at least 0.01'
  ),
})

/**
 * `studentId`/`termId`/`currency` are `@NotNull` and `items` is `@NotEmpty`.
 * Nothing else is sent: the number, the totals and the status are derived by
 * `InvoiceService` and `InvoiceTotals`.
 */
export const invoiceSchema = z.object({
  studentId: z.number('Select a student').int().positive('Select a student'),
  termId: z.number('Select a term').int().positive('Select a term'),
  currency: z.enum(CURRENCIES, 'Choose a currency'),
  items: z.array(invoiceItemSchema).min(1, 'Add at least one line item'),
})

export type InvoiceFormValues = z.infer<typeof invoiceSchema>

/**
 * The running total shown while the dialog is open. It is the same sum
 * `InvoiceService.save` performs over the requested lines; the API stays the
 * source of truth for `totalAmount`, `amountPaid`, `balance` and `status`, so
 * nothing here is ever stored. A line still being typed has no amount yet, hence
 * the optional field.
 */
export function invoiceTotal(
  items: { amount?: number; quantity?: number }[]
): number {
  return (
    items.reduce(
      (total, item) =>
        total + unitPriceInCents(item.amount) * (item.quantity ?? 1),
      0
    ) / 100
  )
}

export function invoiceLineTotal(
  unitPrice: number | undefined,
  quantity: number
): number {
  return (unitPriceInCents(unitPrice) * quantity) / 100
}

function unitPriceInCents(price = 0): number {
  // Shift the decimal text before rounding so inputs like 1.005 round to 101 cents.
  const [digits, exponent = '0'] = String(price).split('e')
  return Math.round(Number(`${digits}e${Number(exponent) + 2}`))
}
