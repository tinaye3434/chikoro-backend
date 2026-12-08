import { PAYMENT_STATUSES, type PaymentStatus } from '@/api/payment-status'
import {
  normalizeSort,
  parseOptionalEnum,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/**
 * `/api/payments` filters on `schoolId`, `invoiceId` and `status` — that is the
 * whole of `PaymentController.Filter`. There is no student or term filter: a
 * payment stores only its invoice's id, so narrowing by student means going
 * through `/finance/invoices` first.
 */
export type PaymentSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
  invoiceId?: number
  status?: PaymentStatus
}

/**
 * The frontend half of `PaymentController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `receiptNumber`, `amount` and `status`.
 * `school` and `currency` are not columns of `payment`, so they cannot be sorted.
 */
export const PAYMENT_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'receiptNumber',
  'amount',
  'status',
] as const

/**
 * Newest first, for the same reason as invoices: `receiptNumber` ends in a random
 * eight-character slice, so sorting by it is not chronological, and "what was
 * receipted lately" is the question this screen answers.
 */
export const PAYMENT_DEFAULT_SORT = 'createdAt,desc'
export const PAYMENT_DEFAULT_PAGE_SIZE = 20

/**
 * `validateSearch` for `/finance/payments`; lives here so tests can reach it.
 * `invoiceId` doubles as the drill-down filter: `/finance/invoices` links here
 * with it set, so the page opens on the payments of one invoice.
 */
export function parsePaymentSearch(
  search: Record<string, unknown>
): PaymentSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, PAYMENT_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, PAYMENT_SORT_FIELDS, PAYMENT_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
    invoiceId: parsePositiveInt(search.invoiceId),
    status: parseOptionalEnum(search.status, PAYMENT_STATUSES),
  }
}

/**
 * The search a drill-down lands on. A typed `<Link>` has to name every required
 * param, so the defaults live here instead of being retyped in
 * `features/invoices/columns.tsx`, and the invoice row links here rather than
 * hand-building a URL string.
 */
export function invoicePaymentsSearch(invoiceId: number): PaymentSearch {
  return {
    page: 0,
    size: PAYMENT_DEFAULT_PAGE_SIZE,
    sort: PAYMENT_DEFAULT_SORT,
    invoiceId,
  }
}
