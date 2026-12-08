import { describe, expect, it } from 'vitest'
import {
  INVOICE_STATUS_LABELS,
  invoiceItemSchema,
  invoiceSchema,
  invoiceTotal,
} from '@/features/invoices/schema'

describe('INVOICE_STATUS_LABELS', () => {
  it('words all three enum values', () => {
    expect(INVOICE_STATUS_LABELS).toEqual({
      UNPAID: 'Unpaid',
      PARTIALLY_PAID: 'Partly paid',
      PAID: 'Paid',
    })
  })
})

describe('invoiceItemSchema', () => {
  it('accepts a fee type and a positive amount', () => {
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 0.01 }).success
    ).toBe(true)
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 1250 }).success
    ).toBe(true)
  })

  it('rejects a missing fee type and a non-positive amount', () => {
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 0, amount: 100 }).success
    ).toBe(false)
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 0 }).success
    ).toBe(false)
    expect(invoiceItemSchema.safeParse({ amount: 100 }).success).toBe(false)
    expect(invoiceItemSchema.safeParse({ feeTypeId: 3 }).success).toBe(false)
  })
})

describe('invoiceSchema', () => {
  const valid = {
    studentId: 7,
    termId: 4,
    currency: 'ZWG' as const,
    items: [{ feeTypeId: 1, amount: 500 }],
  }

  it('accepts a student, a term, a currency and one line', () => {
    expect(invoiceSchema.safeParse(valid).success).toBe(true)
    expect(
      invoiceSchema.safeParse({
        ...valid,
        items: [
          { feeTypeId: 1, amount: 500 },
          { feeTypeId: 2, amount: 250.5 },
        ],
      }).success
    ).toBe(true)
  })

  it('rejects an invoice without line items', () => {
    expect(invoiceSchema.safeParse({ ...valid, items: [] }).success).toBe(false)
  })

  it('rejects a missing student, term or currency', () => {
    expect(invoiceSchema.safeParse({ ...valid, studentId: 0 }).success).toBe(
      false
    )
    expect(invoiceSchema.safeParse({ ...valid, termId: 0 }).success).toBe(false)
    expect(invoiceSchema.safeParse({ ...valid, currency: 'GBP' }).success).toBe(
      false
    )
  })
})

describe('invoiceTotal', () => {
  it('sums the lines and ignores one still being typed', () => {
    expect(invoiceTotal([])).toBe(0)
    expect(invoiceTotal([{ amount: 500 }, { amount: 250.5 }])).toBe(750.5)
    expect(invoiceTotal([{ amount: 500 }, {}])).toBe(500)
  })
})
