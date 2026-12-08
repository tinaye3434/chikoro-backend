import { describe, expect, it } from 'vitest'
import { CURRENCY_LABELS, formatAmount, formatMoney } from '@/lib/money'

describe('formatAmount', () => {
  it('always shows two decimals', () => {
    expect(formatAmount(0)).toBe('0.00')
    expect(formatAmount(100)).toBe('100.00')
  })

  it('keeps the cents that are stored', () => {
    expect(formatAmount(1250.5)).toBe('1,250.50')
    expect(formatAmount(99.99)).toBe('99.99')
  })

  it('groups thousands', () => {
    expect(formatAmount(1234567.891)).toBe('1,234,567.89')
  })
})

describe('formatMoney', () => {
  it('appends the ISO code and never a symbol', () => {
    expect(formatMoney(1250.5, 'USD')).toBe('1,250.50 USD')
    expect(formatMoney(1250.5, 'USD')).not.toContain('$')
    expect(formatMoney(300, 'ZWG')).toBe('300.00 ZWG')
  })

  it('names every enum value', () => {
    expect(CURRENCY_LABELS.USD).toBe('US dollar')
    expect(CURRENCY_LABELS.ZWG).toBe('Zimbabwe Gold')
    expect(CURRENCY_LABELS.ZAR).toBe('South African rand')
  })
})
