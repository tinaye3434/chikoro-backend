import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Footer } from '@/components/layout/footer'
import { SkipToMain } from '@/components/skip-to-main'
import { type ModuleGroup } from './data/sidebar-data'

type GroupLayoutProps = {
  /** The group whose modules this shell lists; it owns the sidebar. */
  group: ModuleGroup
  children?: React.ReactNode
}

/**
 * Shell for `/<group>/*`: sidebar scoped to one group plus the content inset.
 * The launcher at `/` uses `LauncherLayout`, which has no sidebar at all.
 */
export function GroupLayout({ group, children }: GroupLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <SkipToMain />
      <AppSidebar group={group} />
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
