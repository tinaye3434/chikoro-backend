import { apiClient } from './client'
import type { Currency } from './currency'
import type { PaymentStatus } from './payment-status'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * `PaymentResponse` is a normal envelope. `invoiceId` is a **bare id** — a
 * payment stores its invoice's id, not a labelled reference
 * (`specs/11-resource-fields.md`, "Known shape quirks"), so naming the invoice
 * needs `listInvoiceOptions()` in `api/invoices.ts`. `school` is copied from the
 * invoice by `PaymentService.applyRequest` and `currency` is read from the
 * invoice as well, so neither is ever sent.
 */
export type PaymentFields = {
  invoiceId: number
  school: Reference
  amount: number
  receiptNumber: string
  status: PaymentStatus
  currency: Currency
}

export type Payment = ResourceResponse<PaymentFields>

/**
 * `invoiceId` and `status` are `@NotNull` and `amount` is
 * `@DecimalMin(value = "0", inclusive = false)`. `receiptNumber` is optional: a
 * blank value is generated as `RCT-XXXXXXXX` on create and, on update, leaves the
 * stored receipt untouched (`PaymentService.requestedOrGeneratedReceipt` plus the
 * `isBlank()` guard in `update`).
 */
export type PaymentInput = {
  invoiceId: number
  amount: number
  receiptNumber?: string
  status: PaymentStatus
}

/**
 * `/api/payments` filters on `schoolId`, `invoiceId` and `status`. There is no
 * student or term filter: `PaymentController.Filter` only knows those three, so
 * the page exposes exactly them.
 */
export type PaymentListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  invoiceId?: number
  status?: PaymentStatus
}

export async function listPayments(params: PaymentListParams) {
  const response = await apiClient.get<SpringPage<Payment>>('/payments', {
    params,
  })
  return response.data
}

export async function createPayment(input: PaymentInput) {
  const response = await apiClient.post<Payment>('/payments', input)
  return response.data
}

export async function updatePayment(id: number, input: PaymentInput) {
  const response = await apiClient.put<Payment>(`/payments/${id}`, input)
  return response.data
}

export async function deletePayment(id: number) {
  await apiClient.delete(`/payments/${id}`)
}
