/**
 * `CurrencyEnum` on the backend. Shared by fee structures, invoices and
 * payments, so the list lives beside the API layer rather than in one feature
 * folder (same reason as `api/result-status.ts`).
 */
export const CURRENCIES = ['USD', 'ZWG', 'ZAR'] as const

export type Currency = (typeof CURRENCIES)[number]
