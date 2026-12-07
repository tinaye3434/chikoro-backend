import { format, isValid, parseISO } from 'date-fns'

/**
 * Calendar dates (`AcademicYear.startDate`, `Term.endDate`, …) are `LocalDate` on
 * the backend and travel as `yyyy-MM-dd`. They are *dates*, not instants:
 * `new Date('2026-01-01')` parses as UTC midnight and renders the previous day
 * west of Greenwich, so every conversion here stays on the local calendar day.
 */

/** Local calendar day → `yyyy-MM-dd` for a `LocalDate` payload. */
export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/** `yyyy-MM-dd` → `Date` for a `DatePicker`; `undefined` when blank or invalid. */
export function fromIsoDate(value: string): Date | undefined {
  if (!value) return undefined
  const date = parseISO(value)
  return isValid(date) ? date : undefined
}

/** `yyyy-MM-dd` → `1 Jan 2026`; a value that is not a date is returned untouched. */
export function formatIsoDate(value: string): string {
  const date = fromIsoDate(value)
  return date ? format(date, 'd MMM yyyy') : value
}
