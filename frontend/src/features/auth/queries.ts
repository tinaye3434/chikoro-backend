import { queryOptions, useQuery } from '@tanstack/react-query'
import { fetchCurrentUser, type Permission } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import type { Reference } from '@/api/types'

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
 * Whether this session may write in one area — `users:write`, `schools:write`,
 * `catalogue:write`, … (`specs/10-api-contract.md` §7). The list comes from the
 * server (`RoleEnum.permissions()`), so the SPA never rebuilds the writer matrix
 * of `SecurityConfig`; the server still refuses anything the UI forgot to hide.
 *
 * It is the only write gate there is: `PageHeading` asks it for its "Add …" area
 * and `<Can>` for a row button, so no screen re-derives "who may write here".
 */
export function useCan(permission: Permission) {
  const { data } = useCurrentUser()
  return data?.permissions.includes(permission) ?? false
}

/**
 * The campus this session belongs to (`AuthUserResponse.school`), or `null` for an office without
 * one — the system, national and zonal offices. A school office writes its own campus and never
 * chooses one (D19, `SessionCampus` on the server): the forms show it as a read-only line, and the
 * picker is only rendered when this is `null`.
 */
export function useOwnSchool(): Reference | null {
  return useCurrentUser().data?.school ?? null
}
