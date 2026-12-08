import { INVOICE_STATUSES, type InvoiceStatus } from '@/api/invoice-status'
import {
  normalizeSort,
  parseOptionalEnum,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/invoices` filters on `schoolId`, `studentId`, `termId` and `status`, and
 * the page exposes all four: an invoice stores its own school and term, so
 * neither repeats the student.
 */
export type InvoiceSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  termId?: number
  status?: InvoiceStatus
}

/**
 * The frontend half of `InvoiceController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `invoiceNumber`, `totalAmount`,
 * `amountPaid`, `balance` and `status`. `school`, `student` and `term` are joins,
 * not columns, so they cannot be sorted on.
 */
export const INVOICE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'invoiceNumber',
  'totalAmount',
  'amountPaid',
  'balance',
  'status',
] as const

/**
 * Newest first: `invoiceNumber` ends in a random eight-character slice, so
 * sorting by it is not chronological, and "what was billed lately" is the
 * question this screen answers.
 */
export const INVOICE_DEFAULT_SORT = 'createdAt,desc'
export const INVOICE_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/finance/invoices`; lives here so tests can reach it. */
export function parseInvoiceSearch(
  search: Record<string, unknown>
): InvoiceSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, INVOICE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, INVOICE_SORT_FIELDS, INVOICE_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
    studentId: parsePositiveInt(search.studentId),
    termId: parsePositiveInt(search.termId),
    status: parseOptionalEnum(search.status, INVOICE_STATUSES),
  }
}
