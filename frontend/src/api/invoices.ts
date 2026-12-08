import { apiClient } from './client'
import type { Currency } from './currency'
import type { InvoiceStatus } from './invoice-status'
import type { Audit, Reference, SpringPage } from './types'

/**
 * One `InvoiceItemResponse`: a fee type charged on an invoice, already priced.
 * Not exported on its own — a caller always has the whole `Invoice` in hand.
 */
type InvoiceItem = {
  id: number
  feeType: Reference
  amount: number
}

/**
 * `InvoiceResponse` is the one REST payload that is **not** a
 * `ResourceResponse` (`specs/10-api-contract.md`, "The one exception"): the
 * invoice number, the server-computed totals and status, and the line items sit
 * beside `id`/`audit` instead of inside `fields`. Keeping the envelope would
 * mean a second way to read a record, so the type is declared by hand and the
 * exception is recorded in the roadmap (D3) instead of being removed.
 */
export type Invoice = {
  id: number
  invoiceNumber: string
  school: Reference
  student: Reference
  term: Reference
  currency: Currency
  totalAmount: number
  amountPaid: number
  balance: number
  status: InvoiceStatus
  items: InvoiceItem[]
  audit: Audit
}

/**
 * `studentId`, `termId` and `currency` are `@NotNull` and `items` is
 * `@NotEmpty`; each line's `amount` is `@DecimalMin(value = "0", inclusive =
 * false)`. A `PUT` **replaces** the lines (the old rows are deactivated), so the
 * payload always carries the full set. Everything else — number, totals, status
 * — is computed by `InvoiceService` and is not part of the request.
 */
export type InvoiceInput = {
  studentId: number
  termId: number
  currency: Currency
  items: { feeTypeId: number; amount: number }[]
}

/**
 * `/api/invoices` filters on `schoolId`, `studentId`, `termId` and `status`. The
 * page exposes all four: a term pins an academic year but not a student, and the
 * invoice keeps its own copies of the school and the term.
 */
export type InvoiceListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  termId?: number
  status?: InvoiceStatus
}

/**
 * Every row carries its own `items`, so the details and edit dialogs need no
 * second request. `GET /api/invoices/{id}/items` exists on the API but is
 * deliberately not modelled here: nothing would consume it.
 */
export async function listInvoices(params: InvoiceListParams) {
  const response = await apiClient.get<SpringPage<Invoice>>('/invoices', {
    params,
  })
  return response.data
}

export async function createInvoice(input: InvoiceInput) {
  const response = await apiClient.post<Invoice>('/invoices', input)
  return response.data
}

export async function updateInvoice(id: number, input: InvoiceInput) {
  const response = await apiClient.put<Invoice>(`/invoices/${id}`, input)
  return response.data
}

export async function deleteInvoice(id: number) {
  await apiClient.delete(`/invoices/${id}`)
}
