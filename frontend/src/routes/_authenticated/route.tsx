import { createFileRoute, redirect } from '@tanstack/react-router'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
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
  component: AuthenticatedShell,
})

/**
 * Providers plus the one shell (decision D18). Every screen — `/`, the four group dashboards, every
 * module and the errors page — renders inside `DashboardLayout`, so there is one sidebar and one
 * layout for all seven roles and no per-group shell to keep in step.
 */
function AuthenticatedShell() {
  return (
    <SearchProvider>
      <LayoutProvider>
        <DashboardLayout />
      </LayoutProvider>
    </SearchProvider>
  )
}
