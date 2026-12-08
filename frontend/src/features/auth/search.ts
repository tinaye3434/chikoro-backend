/**
 * `/sign-in` carries at most one param: the in-app path to return to after a successful login, which
 * the guard fills in (`?redirect=/people/students?page=1`). Only a rooted single-slash path is kept —
 * `https://evil.example`, `//evil.example` and `/\evil.example` would all turn the sign-in page into an
 * open redirect.
 */
export type SignInSearch = {
  redirect?: string
}

/**
 * `validateSearch` for `/sign-in`. Lives here (not in the route file) so `search.test.ts` can cover the
 * rejected shapes.
 */
export function parseSignInSearch(
  search: Record<string, unknown>
): SignInSearch {
  const raw = Array.isArray(search.redirect)
    ? search.redirect[0]
    : search.redirect
  if (typeof raw !== 'string') return {}
  const redirect = raw.trim()
  if (!redirect.startsWith('/')) return {}
  if (redirect.startsWith('//') || redirect.startsWith('/\\')) return {}
  return { redirect }
}
