/**
 * `InvoiceStatus` on the backend. `InvoiceTotals.statusFor` derives it from the
 * total and the completed payments (`UNPAID`, then `PARTIALLY_PAID`, then
 * `PAID`), so it is never sent in a payload — it can only be filtered on
 * (`?status=`) and read back.
 */
export const INVOICE_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID'] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]
