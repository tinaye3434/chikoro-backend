import { CURRENCIES, type Currency } from '@/api/currency'
import { parseEnum, parsePositiveInt } from '@/lib/list-search'

/**
 * What a billing run bills lives in the URL: the term, the currency, the school
 * and (optionally) a few class years — so "bill Form 2A for Term 1" is a page a
 * clerk can bookmark, reload and share. The fee amounts and the collision rule
 * are the run's payload, not a filter, so they stay on the page.
 */
export type BillingSearch = {
  termId?: number
  schoolId?: number
  currency: Currency
  classYearIds: number[]
}

/**
 * `classYearIds` is written as a comma-joined string so the URL stays short
 * (`?classYearIds=3,4`); a repeated param (`?classYearIds=3&classYearIds=4`),
 * which is what the router serialises an array to, is read as well.
 */
function parseIdList(raw: unknown): number[] {
  const parts = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : []
  const ids = parts
    .map((part) => parsePositiveInt(String(part).trim()))
    .filter((id): id is number => id !== undefined)
  return [...new Set(ids)]
}

/** `validateSearch` for `/finance/invoices/billing`; exported so tests can reach it. */
export function parseBillingSearch(
  search: Record<string, unknown>
): BillingSearch {
  return {
    termId: parsePositiveInt(search.termId),
    schoolId: parsePositiveInt(search.schoolId),
    currency: parseEnum(search.currency, CURRENCIES, 'USD'),
    classYearIds: parseIdList(search.classYearIds),
  }
}
