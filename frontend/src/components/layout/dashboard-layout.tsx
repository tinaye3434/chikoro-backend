import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Footer } from '@/components/layout/footer'
import { SkipToMain } from '@/components/skip-to-main'

type DashboardLayoutProps = {
  children?: React.ReactNode
}

/**
 * The one shell every signed-in role sees (decision D18): a vertical sidebar holding the whole
 * registry, the content inset and the footer. It knows no group and no role — a national
 * administrator, a lecturer and a student differ only by the entries `visibleNavSections` keeps for
 * their role, never by the layout around them.
 *
 * The top bar stays a page element (`layout/header.tsx`, which carries the sidebar trigger): a screen
 * names its own area there (`PageHeading`) instead of the shell guessing it from the URL.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <SkipToMain />
      <AppSidebar />
      <SidebarInset
        className={cn(
          // Set content container, so we can use container queries
          '@container/content',

          // If layout is fixed, set the height
          // to 100svh to prevent overflow
          'has-data-[layout=fixed]:h-svh',

          // If layout is fixed and sidebar is inset,
          // set the height to 100svh - spacing (total margins) to prevent overflow
          'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
        )}
      >
        <div className='flex min-h-0 flex-1 flex-col'>
          {children ?? <Outlet />}
        </div>
        <Footer />
      </SidebarInset>
    </SidebarProvider>
  )
}
