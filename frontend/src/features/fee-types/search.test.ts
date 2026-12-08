import { describe, expect, it } from 'vitest'
import {
  FEE_TYPE_DEFAULT_PAGE_SIZE,
  FEE_TYPE_DEFAULT_SORT,
  parseFeeTypeSearch,
} from '@/features/fee-types/search'

describe('parseFeeTypeSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseFeeTypeSearch({})).toEqual({
      page: 0,
      size: FEE_TYPE_DEFAULT_PAGE_SIZE,
      sort: FEE_TYPE_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseFeeTypeSearch({ page: '2', size: '50', sort: 'name,desc' })
    ).toEqual({ page: 2, size: 50, sort: 'name,desc' })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['feeType.name,asc', 'amount,asc', 'code']) {
      expect(parseFeeTypeSearch({ sort })).toMatchObject({
        sort: FEE_TYPE_DEFAULT_SORT,
      })
    }
  })

  it('drops filters this resource does not have', () => {
    expect(parseFeeTypeSearch({ schoolId: '4', code: 'TUITION' })).toEqual({
      page: 0,
      size: FEE_TYPE_DEFAULT_PAGE_SIZE,
      sort: FEE_TYPE_DEFAULT_SORT,
    })
  })
})
