import { apiClient } from './client'
import type { Currency } from './currency'
import type { InvoiceStatus } from './invoice-status'
import type { Audit, Reference, SpringPage } from './types'

/**
 * One invoice, reduced to what a picker or a facet needs. It carries the
 * outstanding `balance` as well, which is what the payment form shows under the
 * amount field so most "completed payments cannot exceed invoice total" answers
 * never happen.
 */
export type InvoiceOption = Reference & {
  invoiceNumber: string
  studentLabel: string
  balance: number
  currency: Currency
}

/**
 * One `InvoiceItemResponse`: a fee type charged on an invoice, already priced.
 * Not exported on its own — a caller always has the whole `Invoice` in hand.
 */
type InvoiceItem = {
  id: number
  feeType: Reference
  quantity: number
  unitPrice: number
  /** Extended total, calculated by the server as quantity × unit price. */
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
  items: { feeTypeId: number; amount: number; quantity?: number }[]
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

/**
 * Invoice picker options. `listOptions` in `api/lookups.ts` is typed on
 * `ResourceResponse`, which an invoice is not (see `Invoice` above), so the
 * mapping lives here instead of being bolted onto the shared helper. One request
 * per page, capped at the API's maximum page size like every other option list.
 */
export async function listInvoiceOptions(): Promise<InvoiceOption[]> {
  const page = await listInvoices({
    page: 0,
    size: 100,
    sort: 'invoiceNumber,asc',
  })
  return page.content.map((invoice) => ({
    id: invoice.id,
    label: `${invoice.invoiceNumber} · ${invoice.student.label}`,
    invoiceNumber: invoice.invoiceNumber,
    studentLabel: invoice.student.label,
    balance: invoice.balance,
    currency: invoice.currency,
  }))
}

/** One student's verdict in a billing run (decision D19). */
export type BulkInvoiceRowStatus = 'VALID' | 'CREATED' | 'SKIPPED' | 'FAILED'

/**
 * A row of `BulkInvoiceReport.rows`: who was considered and what became of them.
 * `SKIPPED` means "an invoice already exists"; `FAILED` means "not billed, a
 * person has to look" — the `message` says why in both cases.
 */
type BulkInvoiceRow = {
  studentId: number
  studentLabel: string
  status: BulkInvoiceRowStatus
  invoiceId: number | null
  invoiceNumber: string | null
  message: string | null
}

/**
 * `BulkInvoiceReport` is the second documented exception to the envelope
 * (`specs/10-api-contract.md` §9): a call names a roster and answers per student,
 * so neither the paged envelope nor a single `ResourceResponse` applies.
 */
export type BulkInvoiceReport = {
  dryRun: boolean
  termId: number
  currency: Currency
  total: number
  valid: number
  created: number
  skipped: number
  failed: number
  rows: BulkInvoiceRow[]
}

/**
 * One billing run. The roster is resolved by the server — a page is capped at 100
 * rows, so the browser cannot enumerate a school — and `studentIds` only narrows
 * what the `selector` resolves; an id the selector does not resolve is reported,
 * never silently dropped. A line without `amount` takes the national price list.
 *
 * `selector.schoolId` is the campus **only** for an office that has none of its
 * own (the system administrator): a school office bills its own school, and the
 * server refuses another campus (D19).
 */
export type BulkInvoiceInput = {
  dryRun: boolean
  termId: number
  currency: Currency
  items: { feeTypeId: number; amount?: number; quantity?: number }[]
  selector: { schoolId?: number; schoolClassIds?: number[] }
  studentIds?: number[]
  onExisting?: 'SKIP' | 'FAIL'
}

/** The server's own ceiling (`InvoiceBillingService.MAX_STUDENTS`). */
export const MAX_BULK_INVOICES = 500

export async function bulkInvoice(input: BulkInvoiceInput) {
  const response = await apiClient.post<BulkInvoiceReport>(
    '/invoices/bulk',
    input
  )
  return response.data
}
