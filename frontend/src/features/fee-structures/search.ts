import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

/** `/api/fee-structures` filters on `schoolId` only. */
export type FeeStructureSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

/**
 * The frontend half of `FeeStructureController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `amount` and `currency`.
 * `school` and `feeType` are joins, not columns, so they cannot be sorted on.
 */
export const FEE_STRUCTURE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'amount',
  'currency',
] as const

/** Cheapest first: a fee schedule reads like a price list. */
export const FEE_STRUCTURE_DEFAULT_SORT = 'amount,asc'
export const FEE_STRUCTURE_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/finance/fees/structures`; tested from here. */
export function parseFeeStructureSearch(
  search: Record<string, unknown>
): FeeStructureSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, FEE_STRUCTURE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      FEE_STRUCTURE_SORT_FIELDS,
      FEE_STRUCTURE_DEFAULT_SORT
    ),
    schoolId: parsePositiveInt(search.schoolId),
  }
}
