import { describe, expect, it } from 'vitest'
import {
  PAYMENT_DEFAULT_PAGE_SIZE,
  PAYMENT_DEFAULT_SORT,
  invoicePaymentsSearch,
  parsePaymentSearch,
} from '@/features/payments/search'

describe('parsePaymentSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parsePaymentSearch({})).toEqual({
      page: 0,
      size: PAYMENT_DEFAULT_PAGE_SIZE,
      sort: PAYMENT_DEFAULT_SORT,
      schoolId: undefined,
      invoiceId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parsePaymentSearch({
        page: '2',
        size: '50',
        sort: 'amount,desc',
        schoolId: '3',
        invoiceId: '11',
        status: 'COMPLETED',
      })
    ).toEqual({
      page: 2,
      size: 50,
      sort: 'amount,desc',
      schoolId: 3,
      invoiceId: 11,
      status: 'COMPLETED',
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of [
      'currency,asc',
      'school.label,asc',
      'invoiceId,asc',
      'amount',
    ]) {
      expect(parsePaymentSearch({ sort })).toMatchObject({
        sort: PAYMENT_DEFAULT_SORT,
      })
    }
  })

  it('accepts every sortable field the controller exposes', () => {
    for (const field of ['receiptNumber', 'amount', 'status']) {
      for (const sort of [`${field},asc`, `${field},desc`]) {
        expect(parsePaymentSearch({ sort })).toMatchObject({ sort })
      }
    }
  })

  it('drops ids that are not positive integers', () => {
    expect(parsePaymentSearch({ schoolId: 'abc', invoiceId: 0 })).toMatchObject(
      {
        schoolId: undefined,
        invoiceId: undefined,
      }
    )
  })

  it('drops an unknown status instead of defaulting it', () => {
    expect(parsePaymentSearch({ status: 'REFUNDED' })).toMatchObject({
      status: undefined,
    })
    expect(parsePaymentSearch({ status: 'FAILED' })).toMatchObject({
      status: 'FAILED',
    })
  })

  it('clamps an unsupported page size', () => {
    expect(parsePaymentSearch({ size: '37' })).toMatchObject({
      size: PAYMENT_DEFAULT_PAGE_SIZE,
    })
  })
})

describe('invoicePaymentsSearch', () => {
  it('lands on the first page of one invoice, with the defaults intact', () => {
    expect(invoicePaymentsSearch(42)).toEqual({
      page: 0,
      size: PAYMENT_DEFAULT_PAGE_SIZE,
      sort: PAYMENT_DEFAULT_SORT,
      invoiceId: 42,
    })
  })

  it('survives its own parser, so the drill-down URL round-trips', () => {
    expect(parsePaymentSearch({ ...invoicePaymentsSearch(42) })).toMatchObject({
      page: 0,
      size: PAYMENT_DEFAULT_PAGE_SIZE,
      sort: PAYMENT_DEFAULT_SORT,
      invoiceId: 42,
    })
  })
})
