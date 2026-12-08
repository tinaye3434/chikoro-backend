import { describe, expect, it } from 'vitest'
import {
  INVOICE_DEFAULT_PAGE_SIZE,
  INVOICE_DEFAULT_SORT,
  parseInvoiceSearch,
} from '@/features/invoices/search'

describe('parseInvoiceSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseInvoiceSearch({})).toEqual({
      page: 0,
      size: INVOICE_DEFAULT_PAGE_SIZE,
      sort: INVOICE_DEFAULT_SORT,
      schoolId: undefined,
      studentId: undefined,
      termId: undefined,
      status: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseInvoiceSearch({
        page: '1',
        size: '100',
        sort: 'totalAmount,asc',
        schoolId: '2',
        studentId: '7',
        termId: '4',
        status: 'PARTIALLY_PAID',
      })
    ).toEqual({
      page: 1,
      size: 100,
      sort: 'totalAmount,asc',
      schoolId: 2,
      studentId: 7,
      termId: 4,
      status: 'PARTIALLY_PAID',
    })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['student,asc', 'term.name,desc', 'totalAmount']) {
      expect(parseInvoiceSearch({ sort })).toMatchObject({
        sort: INVOICE_DEFAULT_SORT,
      })
    }
  })

  it('accepts every sortable field the controller exposes', () => {
    for (const field of [
      'invoiceNumber',
      'totalAmount',
      'amountPaid',
      'balance',
      'status',
    ]) {
      const sorts = [`${field},asc`, `${field},desc`]
      for (const sort of sorts) {
        expect(parseInvoiceSearch({ sort })).toMatchObject({ sort })
      }
    }
  })

  it('drops ids that are not positive integers', () => {
    expect(
      parseInvoiceSearch({ schoolId: 'abc', studentId: 0, termId: -2 })
    ).toMatchObject({
      schoolId: undefined,
      studentId: undefined,
      termId: undefined,
    })
  })

  it('drops an unknown status instead of defaulting it', () => {
    expect(parseInvoiceSearch({ status: 'OVERDUE' })).toMatchObject({
      status: undefined,
    })
    expect(parseInvoiceSearch({ status: 'PAID' })).toMatchObject({
      status: 'PAID',
    })
  })

  it('clamps an unsupported page size', () => {
    expect(parseInvoiceSearch({ size: '37' })).toMatchObject({
      size: INVOICE_DEFAULT_PAGE_SIZE,
    })
  })
})
