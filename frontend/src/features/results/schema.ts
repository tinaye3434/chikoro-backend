import { z } from 'zod'
import type { ResultStatus } from '@/api/result-status'

/** UI wording for `ResultStatus`; the API values are the enum names. */
export const RESULT_STATUS_LABELS: Record<ResultStatus, string> = {
  PASS: 'Pass',
  FAIL: 'Fail',
}

const MARK_FORMAT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})

/**
 * `mark` and `maxMark` are `DECIMAL(38, 2)`, so a stored `85.50` arrives as
 * `85.5` and must render as `85.5`, not `85.50` — trailing zeros are noise on a
 * mark. Kept here so tables, detail dialogs and toasts agree.
 */
export function formatMark(value: number): string {
  return MARK_FORMAT.format(value)
}

/**
 * The two halves of `ResultSupport`'s rule (`0 <= mark <= maxMark`,
 * `maxMark > 0`). Bean validation already rejects a negative `mark` and a
 * non-positive `maxMark`, but the relation between the two is only checked in
 * `ResultSupport`, so both result schemas reuse these and then compare the pair.
 */
export const markField = z
  .number('Enter a mark')
  .min(0, 'Mark must be between zero and maxMark')

export const maxMarkField = z
  .number('Enter the maximum mark')
  .positive('Max mark must be greater than zero')
