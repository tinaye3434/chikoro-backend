import { useQueries } from '@tanstack/react-query'
import type { LinkProps } from '@tanstack/react-router'
import {
  type CountFilters,
  type CountableResource,
  countResource,
} from '@/api/dashboard'
import { queryKeys } from '@/api/query-keys'
import type { Reference } from '@/api/types'
import { type ModuleGroupId } from '@/components/layout/data/sidebar-data'

/** A dashboard is a snapshot, not a live view. */
const DASHBOARD_STALE_TIME = 60 * 1000

export type ModuleTarget = {
  group: ModuleGroupId
  /** `$module` segment of the group's placeholder route. */
  slug: string
}

export type CountRequest = {
  label: string
  resource: CountableResource
  filters?: CountFilters
  /** Where the number comes from, so a card can drill into its list. */
  to?: NonNullable<LinkProps['to']>
  /** Drill-down for a module that is still a `$module` placeholder. */
  moduleLink?: ModuleTarget
}

export type KpiValue = {
  label: string
  value: number | undefined
  isLoading: boolean
  isError: boolean
  to?: NonNullable<LinkProps['to']>
  moduleLink?: ModuleTarget
}

export type BarDatum = {
  label: string
  value: number
}

/** One count per request, batched into a single `useQueries` call. */
export function useResourceCounts(requests: CountRequest[]): KpiValue[] {
  const queries = useQueries({
    queries: requests.map((request) => ({
      queryKey: queryKeys.dashboard(request.resource, request.filters),
      queryFn: () => countResource(request.resource, request.filters),
      staleTime: DASHBOARD_STALE_TIME,
    })),
  })

  return requests.map((request, index) => ({
    label: request.label,
    value: queries[index].data,
    isLoading: queries[index].isPending,
    isError: queries[index].isError,
    to: request.to,
    moduleLink: request.moduleLink,
  }))
}

/**
 * Counts one resource per option list entry (classes per school, offerings per
 * study year, …) so a chart is always made of real totals.
 */
export function useCountsByLabel(
  items: Reference[],
  resource: CountableResource,
  filterKey: keyof CountFilters
): { data: BarDatum[]; isLoading: boolean; isError: boolean } {
  const queries = useQueries({
    queries: items.map((item) => {
      const filters = filtersFor(filterKey, item.id)
      return {
        queryKey: queryKeys.dashboard(resource, filters),
        queryFn: () => countResource(resource, filters),
        staleTime: DASHBOARD_STALE_TIME,
      }
    }),
  })

  return {
    data: items.map((item, index) => ({
      label: item.label,
      value: queries[index].data ?? 0,
    })),
    isLoading: queries.some((query) => query.isPending),
    isError: queries.some((query) => query.isError),
  }
}

function filtersFor(filterKey: keyof CountFilters, id: number): CountFilters {
  const filters: CountFilters = {}
  filters[filterKey] = id
  return filters
}
