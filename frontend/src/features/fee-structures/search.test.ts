import { describe, expect, it } from 'vitest'
import {
  FEE_STRUCTURE_DEFAULT_PAGE_SIZE,
  FEE_STRUCTURE_DEFAULT_SORT,
  parseFeeStructureSearch,
} from '@/features/fee-structures/search'

describe('parseFeeStructureSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseFeeStructureSearch({})).toEqual({
      page: 0,
      size: FEE_STRUCTURE_DEFAULT_PAGE_SIZE,
      sort: FEE_STRUCTURE_DEFAULT_SORT,
      schoolId: undefined,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseFeeStructureSearch({
        page: '2',
        size: '50',
        sort: 'currency,asc',
        schoolId: '4',
      })
    ).toEqual({ page: 2, size: 50, sort: 'currency,asc', schoolId: 4 })
  })

  it('rejects a sort the backend would refuse', () => {
    for (const sort of ['school.name,asc', 'feeType,asc', 'amount']) {
      expect(parseFeeStructureSearch({ sort })).toMatchObject({
        sort: FEE_STRUCTURE_DEFAULT_SORT,
      })
    }
  })

  it('drops a schoolId that is not a positive integer', () => {
    expect(parseFeeStructureSearch({ schoolId: 'x' })).toMatchObject({
      schoolId: undefined,
    })
    expect(parseFeeStructureSearch({ schoolId: 0 })).toMatchObject({
      schoolId: undefined,
    })
  })

  it('drops a feeTypeId, which is not a filter on this resource', () => {
    expect(parseFeeStructureSearch({ feeTypeId: '3' })).toEqual({
      page: 0,
      size: FEE_STRUCTURE_DEFAULT_PAGE_SIZE,
      sort: FEE_STRUCTURE_DEFAULT_SORT,
      schoolId: undefined,
    })
  })
})
