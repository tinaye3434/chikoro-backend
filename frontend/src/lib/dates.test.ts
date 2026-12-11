import { describe, expect, it } from 'vitest'
import {
  calendarWindow,
  formatIsoDate,
  fromIsoDate,
  toIsoDate,
} from '@/lib/dates'

describe('ISO calendar date helpers', () => {
  it('writes a local calendar day as yyyy-MM-dd', () => {
    expect(toIsoDate(new Date(2026, 0, 1))).toBe('2026-01-01')
    expect(toIsoDate(new Date(2026, 11, 31))).toBe('2026-12-31')
  })

  it('reads yyyy-MM-dd back as the same local calendar day', () => {
    expect(fromIsoDate('2026-03-09')).toEqual(new Date(2026, 2, 9))
  })

  it('round-trips without shifting the day', () => {
    const date = fromIsoDate('2026-03-09')
    expect(date && toIsoDate(date)).toBe('2026-03-09')
  })

  it('treats blank and unparsable values as absent', () => {
    expect(fromIsoDate('')).toBeUndefined()
    expect(fromIsoDate('not-a-date')).toBeUndefined()
  })

  it('formats for display without shifting the day', () => {
    expect(formatIsoDate('2026-01-01')).toBe('1 Jan 2026')
    expect(formatIsoDate('')).toBe('')
    expect(formatIsoDate('not-a-date')).toBe('not-a-date')
  })
})

describe('calendar window', () => {
  const today = new Date(2026, 11, 11)

  it('opens the future only when asked', () => {
    const range = calendarWindow({ today })
    expect(range.startMonth).toEqual(new Date(2016, 0, 1))
    expect(range.endMonth).toEqual(new Date(2026, 11, 1))
    expect(calendarWindow({ yearsForward: 10, today }).endMonth).toEqual(
      new Date(2036, 11, 1)
    )
  })

  it('browses back as far as the caller needs', () => {
    const range = calendarWindow({ yearsBack: 126, today })
    expect(range.startMonth).toEqual(new Date(1900, 0, 1))
  })
})
