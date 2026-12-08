/**
 * `PaymentStatus` on the backend. Unlike `InvoiceStatus` this one **is** writable:
 * `PaymentRequest.status` is `@NotNull`, and only `COMPLETED` money is summed by
 * `PaymentService.completedPayments` (`PENDING` and `FAILED` never move
 * `invoice.amountPaid`). It is also a filter (`?status=`) and a sort key.
 */
export const PAYMENT_STATUSES = ['PENDING', 'COMPLETED', 'FAILED'] as const

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
