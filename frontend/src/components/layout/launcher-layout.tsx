import { Link, Outlet, useLocation } from '@tanstack/react-router'
import { ConfigDrawer } from '@/components/config-drawer'
import { moduleGroups } from '@/components/layout/data/sidebar-data'
import { Footer } from '@/components/layout/footer'
import { TopNav } from '@/components/layout/top-nav'
import { Search } from '@/components/search'
import { SkipToMain } from '@/components/skip-to-main'
import { ThemeSwitch } from '@/components/theme-switch'
import { UserMenu } from '@/features/auth/user-menu'

/**
 * Shell for `/`: a horizontal launcher with no sidebar. Picking a group moves
 * into that group's `GroupLayout`, which is where the sidebar lives.
 */
export function LauncherLayout({ children }: { children?: React.ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const links = moduleGroups.map((group) => ({
    title: group.title,
    href: group.to,
    isActive: pathname.startsWith(group.to),
  }))

  return (
    <div className='flex min-h-svh flex-col'>
      <SkipToMain />
      <header className='sticky top-0 z-50 border-b bg-background/95 backdrop-blur'>
        <div className='mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4'>
          <Link to='/' className='grid text-start text-sm leading-tight'>
            <span className='font-bold'>School Management</span>
            <span className='truncate text-xs text-muted-foreground'>
              All groups
            </span>
          </Link>
          <TopNav className='ms-2 me-auto' links={links} />
          <Search className='hidden lg:flex lg:w-52 xl:w-64' />
          <UserMenu />
          <ThemeSwitch />
          {/* No SidebarProvider here: the drawer hides its sidebar-only controls. */}
          <ConfigDrawer withSidebar={false} />
        </div>
      </header>
      <div className='@container/content flex min-h-0 flex-1 flex-col'>
        {children ?? <Outlet />}
      </div>
      <Footer />
    </div>
  )
}
