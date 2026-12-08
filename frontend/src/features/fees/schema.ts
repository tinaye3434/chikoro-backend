import { z } from 'zod'
import { CURRENCIES } from '@/api/currency'

/**
 * `amount` is `DECIMAL(38, 2)` on `@DecimalMin(value = "0", inclusive = false)`
 * and `currency` is `CurrencyEnum`, so there is nothing to invent here: a
 * non-positive amount is blocked client-side and an unknown code cannot be
 * typed, because the field is a `Select` over the enum.
 */
export const amountField = z
  .number('Enter an amount')
  .positive('Amount must be greater than zero')

export const currencyField = z.enum(CURRENCIES, 'Choose a currency')
