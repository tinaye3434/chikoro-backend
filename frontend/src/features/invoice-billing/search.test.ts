import { describe, expect, it } from 'vitest'
import { parseBillingSearch } from '@/features/invoice-billing/search'

describe('parseBillingSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseBillingSearch({})).toEqual({
      termId: undefined,
      schoolId: undefined,
      currency: 'USD',
      classYearIds: [],
    })
  })

  it('keeps a valid selection untouched', () => {
    expect(
      parseBillingSearch({
        termId: '4',
        schoolId: '2',
        currency: 'ZWG',
        classYearIds: [3, 5],
      })
    ).toEqual({
      termId: 4,
      schoolId: 2,
      currency: 'ZWG',
      classYearIds: [3, 5],
    })
  })

  /** A bookmarked link spells the list out, so both forms have to parse. */
  it('reads the list from a comma-joined string as well as from an array', () => {
    expect(parseBillingSearch({ classYearIds: '3,5' })).toMatchObject({
      classYearIds: [3, 5],
    })
    expect(parseBillingSearch({ classYearIds: ['3', '5'] })).toMatchObject({
      classYearIds: [3, 5],
    })
  })

  it('drops ids that are not positive integers and repeats', () => {
    expect(
      parseBillingSearch({ classYearIds: '3,abc,0,-2,3,5' })
    ).toMatchObject({ classYearIds: [3, 5] })
    expect(parseBillingSearch({ termId: 'abc', schoolId: 0 })).toMatchObject({
      termId: undefined,
      schoolId: undefined,
    })
  })

  it('falls back to USD for an unknown currency', () => {
    expect(parseBillingSearch({ currency: 'GBP' })).toMatchObject({
      currency: 'USD',
    })
    expect(parseBillingSearch({ currency: 'ZAR' })).toMatchObject({
      currency: 'ZAR',
    })
  })
})
