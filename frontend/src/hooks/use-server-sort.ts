import { useMemo } from 'react'
import type { OnChangeFn, SortingState } from '@tanstack/react-table'
import { sortFromSortingState, sortStateFromSort } from '@/lib/list-search'

type UseServerSortParams = {
  /** Current `sort` search param, e.g. `studentNumber,asc`. */
  sort: string
  /** Backend allow-list for this resource (`Controller.sortableFields()`). */
  sortableFields: readonly string[]
  /** Sort applied when the URL has none, or one the backend would reject. */
  fallbackSort: string
  /** Called with the new `field,asc|desc` string; reset the page at the call site. */
  onSortChange: (sort: string) => void
}

/**
 * Bridges TanStack Table's `SortingState` and the URL `sort` param. The table
 * sorts on the server (`manualSorting`), so this only translates client clicks
 * into a `field,asc|desc` string and back.
 */
export function useServerSort({
  sort,
  sortableFields,
  fallbackSort,
  onSortChange,
}: UseServerSortParams): {
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
} {
  const sorting = useMemo(
    () => sortStateFromSort(sort, sortableFields, fallbackSort),
    [sort, sortableFields, fallbackSort]
  )

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    const nextSort = sortFromSortingState(next, sortableFields, fallbackSort)
    if (nextSort !== sort) onSortChange(nextSort)
  }

  return { sorting, onSortingChange }
}
