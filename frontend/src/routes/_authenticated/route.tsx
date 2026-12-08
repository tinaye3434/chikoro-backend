import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { currentUserQueryOptions } from '@/features/auth/queries'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated')({
  /**
   * The session guard for every screen, `/` included (`specs/10-api-contract.md` §7: `/api/**` needs
   * the `SCHOOLSESSION` cookie). An anonymous visitor is sent to `/sign-in` and brought back to the URL
   * it asked for — `parseSignInSearch` is what keeps that param from becoming an open redirect.
   */
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(
      currentUserQueryOptions
    )
    if (!user) {
      throw redirect({
        to: '/sign-in',
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  component: AuthenticatedProviders,
})

/**
 * Providers only — the chrome belongs to the shells: `LauncherLayout` for `/`
 * (no sidebar) and `GroupLayout` for every `/<group>/*` route (sidebar).
 */
function AuthenticatedProviders() {
  return (
    <SearchProvider>
      <LayoutProvider>
        <Outlet />
      </LayoutProvider>
    </SearchProvider>
  )
}
