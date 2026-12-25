import { describe, expect, it } from 'vitest'
import {
  INVOICE_STATUS_LABELS,
  invoiceItemSchema,
  invoiceLineTotal,
  invoiceQuantityField,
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
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 0.01, quantity: 1 })
        .success
    ).toBe(true)
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 1250, quantity: 1 })
        .success
    ).toBe(true)
  })

  it('validates positive whole quantities', () => {
    expect(invoiceQuantityField.safeParse(1).success).toBe(true)
    expect(invoiceQuantityField.safeParse(2147483647).success).toBe(true)
    expect(invoiceQuantityField.safeParse(0).success).toBe(false)
    expect(invoiceQuantityField.safeParse(1.5).success).toBe(false)
    expect(invoiceQuantityField.safeParse(2147483648).success).toBe(false)
    expect(
      invoiceItemSchema.safeParse({
        feeTypeId: 3,
        amount: 10,
        quantity: 2,
      }).success
    ).toBe(true)
  })

  it('rejects a missing fee type and a non-positive amount', () => {
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 0, amount: 100, quantity: 1 })
        .success
    ).toBe(false)
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, amount: 0, quantity: 1 })
        .success
    ).toBe(false)
    expect(
      invoiceItemSchema.safeParse({ amount: 100, quantity: 1 }).success
    ).toBe(false)
    expect(
      invoiceItemSchema.safeParse({ feeTypeId: 3, quantity: 1 }).success
    ).toBe(false)
  })
})

describe('invoiceSchema', () => {
  const valid = {
    studentId: 7,
    termId: 4,
    currency: 'ZWG' as const,
    items: [{ feeTypeId: 1, amount: 500, quantity: 1 }],
  }

  it('accepts a student, a term, a currency and one line', () => {
    expect(invoiceSchema.safeParse(valid).success).toBe(true)
    expect(
      invoiceSchema.safeParse({
        ...valid,
        items: [
          { feeTypeId: 1, amount: 500, quantity: 1 },
          { feeTypeId: 2, amount: 250.5, quantity: 2 },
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
    expect(invoiceTotal([{ amount: 50, quantity: 3 }])).toBe(150)
    expect(invoiceTotal([{ amount: 500 }, {}])).toBe(500)
  })
})

describe('invoiceLineTotal', () => {
  it('rounds the unit price before multiplying by quantity', () => {
    expect(invoiceLineTotal(10.005, 3)).toBe(30.03)
    expect(invoiceLineTotal(1.005, 3)).toBe(3.03)
    expect(invoiceLineTotal(undefined, 2)).toBe(0)
  })
})
