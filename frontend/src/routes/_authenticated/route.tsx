import { Outlet, createFileRoute } from '@tanstack/react-router'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated')({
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
