import { normalizeSort, parsePage, parsePageSize } from '@/lib/list-search'

/** `/api/fee-types` exposes no filters — only paging and sort. */
export type FeeTypeSearch = {
  page: number
  size: number
  sort: string
}

/**
 * The frontend half of `FeeTypeController.sortableFields()`: the base
 * allow-list (`id`, `createdAt`, `updatedAt`) plus `code` and `name`.
 */
export const FEE_TYPE_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'code',
  'name',
] as const

/** Alphabetical by code: the catalogue is read as a reference list. */
export const FEE_TYPE_DEFAULT_SORT = 'code,asc'
export const FEE_TYPE_DEFAULT_PAGE_SIZE = 20

/** `validateSearch` for `/finance/fees`; tested from `search.test.ts`. */
export function parseFeeTypeSearch(
  search: Record<string, unknown>
): FeeTypeSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, FEE_TYPE_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(
      search.sort,
      FEE_TYPE_SORT_FIELDS,
      FEE_TYPE_DEFAULT_SORT
    ),
  }
}
