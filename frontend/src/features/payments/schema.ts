import { z } from 'zod'
import { PAYMENT_STATUSES, type PaymentStatus } from '@/api/payment-status'
import { amountField } from '@/features/fees/schema'

/** UI wording for `PaymentStatus`; the API values are the enum names. */
export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
}

/**
 * `invoiceId` and `status` are `@NotNull` and `amount` repeats
 * `@DecimalMin(value = "0", inclusive = false)`, so the shared `amountField` is
 * reused rather than copied with a second message.
 *
 * `receiptNumber` is the one rule with no bean validation behind it: the column is
 * `VARCHAR(255)` and `PaymentService.requestedOrGeneratedReceipt` treats a blank
 * value as "generate `RCT-XXXXXXXX`" on create and "keep the stored number" on
 * update, so the field is optional and blank is always a valid answer.
 */
export const paymentSchema = z.object({
  invoiceId: z.number('Select an invoice').int().positive('Select an invoice'),
  amount: amountField,
  receiptNumber: z
    .string()
    .trim()
    .max(255, 'Receipt number must be 255 characters or fewer'),
  status: z.enum(PAYMENT_STATUSES, 'Choose a status'),
})

export type PaymentFormValues = z.infer<typeof paymentSchema>
