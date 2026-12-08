import type { Currency } from '@/api/currency'

/** UI wording for `CurrencyEnum`; the API values are the ISO codes. */
export const CURRENCY_LABELS: Record<Currency, string> = {
  USD: 'US dollar',
  ZWG: 'Zimbabwe Gold',
  ZAR: 'South African rand',
}

/**
 * Money columns are `DECIMAL(38, 2)`, so two decimals are always shown — unlike
 * `formatMark`, where a trailing zero is noise. Grouping matches `formatMark`.
 */
const MONEY_FORMAT = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Renders `1,250.00` — the amount alone, for a column that has its own currency
 * cell beside it.
 */
export function formatAmount(amount: number): string {
  return MONEY_FORMAT.format(amount)
}

/**
 * Renders `1,250.00 USD`. The currency code is appended rather than rendered
 * through `style: 'currency'` because `ZWG` has no stable symbol across ICU
 * versions, and a screen that shows `$` for a rand amount would be wrong.
 */
export function formatMoney(amount: number, currency: Currency): string {
  return `${formatAmount(amount)} ${currency}`
}
