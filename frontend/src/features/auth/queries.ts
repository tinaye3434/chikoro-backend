import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchCurrentUser } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'

/**
 * Shared by the `_authenticated` guard, the sign-in page and the user menu.
 *
 * - `retry: false`: an anonymous probe is an expected `401`, not a flaky request.
 * - `staleTime`: every navigation runs the guard, and asking `/api/auth/me` on each one would be a
 *   round trip per click; five minutes still notices a 30-minute session going away long before it does.
 */
export const currentUserQueryOptions = queryOptions({
  queryKey: queryKeys.currentUser,
  queryFn: fetchCurrentUser,
  staleTime: 5 * 60 * 1000,
  retry: false,
})

export function useCurrentUser() {
  return useQuery(currentUserQueryOptions)
}

/**
 * Whether this session may write. Every write on a resource path is `ADMIN`-only
 * server-side (`specs/10-api-contract.md` §7), so the UI hides the affordances
 * instead of letting a click fail with `403`; reads stay open to any session.
 */
export function useCanWrite() {
  const { data } = useCurrentUser()
  return data?.role === 'ADMIN'
}
