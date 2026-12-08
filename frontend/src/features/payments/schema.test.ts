import { describe, expect, it } from 'vitest'
import {
  PAYMENT_STATUS_LABELS,
  paymentSchema,
} from '@/features/payments/schema'

describe('PAYMENT_STATUS_LABELS', () => {
  it('words all three enum values', () => {
    expect(PAYMENT_STATUS_LABELS).toEqual({
      PENDING: 'Pending',
      COMPLETED: 'Completed',
      FAILED: 'Failed',
    })
  })
})

describe('paymentSchema', () => {
  const valid = {
    invoiceId: 12,
    amount: 250,
    receiptNumber: 'RCT-00000001',
    status: 'COMPLETED' as const,
  }

  it('accepts an invoice, a positive amount and a status', () => {
    expect(paymentSchema.safeParse(valid).success).toBe(true)
    expect(paymentSchema.safeParse({ ...valid, amount: 0.01 }).success).toBe(
      true
    )
  })

  it('accepts a blank receipt number, because the server fills one in', () => {
    const parsed = paymentSchema.safeParse({ ...valid, receiptNumber: '' })
    expect(parsed.success).toBe(true)
    expect(parsed.data?.receiptNumber).toBe('')
  })

  it('trims a receipt number and rejects one longer than the column', () => {
    expect(
      paymentSchema.safeParse({ ...valid, receiptNumber: '  RCT-1  ' }).data
        ?.receiptNumber
    ).toBe('RCT-1')
    expect(
      paymentSchema.safeParse({ ...valid, receiptNumber: 'x'.repeat(256) })
        .success
    ).toBe(false)
  })

  it('rejects a missing invoice, a non-positive amount and a foreign status', () => {
    expect(paymentSchema.safeParse({ ...valid, invoiceId: 0 }).success).toBe(
      false
    )
    expect(paymentSchema.safeParse({ ...valid, amount: 0 }).success).toBe(false)
    expect(paymentSchema.safeParse({ ...valid, amount: -5 }).success).toBe(
      false
    )
    expect(
      paymentSchema.safeParse({ ...valid, status: 'REFUNDED' }).success
    ).toBe(false)
  })
})
