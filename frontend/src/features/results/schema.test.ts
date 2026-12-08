import { describe, expect, it } from 'vitest'
import {
  RESULT_STATUS_LABELS,
  formatMark,
  markField,
  maxMarkField,
} from '@/features/results/schema'

describe('formatMark', () => {
  it('drops the trailing zeros of a DECIMAL(38, 2)', () => {
    expect(formatMark(85)).toBe('85')
    expect(formatMark(85.5)).toBe('85.5')
    expect(formatMark(0)).toBe('0')
  })

  it('keeps at most two fraction digits', () => {
    expect(formatMark(66.666)).toBe('66.67')
  })
})

describe('RESULT_STATUS_LABELS', () => {
  it('words both enum values', () => {
    expect(RESULT_STATUS_LABELS).toEqual({ PASS: 'Pass', FAIL: 'Fail' })
  })
})

describe('mark fields', () => {
  it('accepts a mark within the maximum', () => {
    expect(markField.safeParse(0).success).toBe(true)
    expect(markField.safeParse(42.5).success).toBe(true)
    expect(maxMarkField.safeParse(100).success).toBe(true)
  })

  it('rejects a missing or negative mark and a non-positive maximum', () => {
    expect(markField.safeParse(undefined).success).toBe(false)
    expect(markField.safeParse(-1).success).toBe(false)
    expect(maxMarkField.safeParse(0).success).toBe(false)
    expect(maxMarkField.safeParse(undefined).success).toBe(false)
  })
})
