import { ROLE_LABELS } from '@/api/auth'
import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { useCurrentUser } from '@/features/auth/queries'
import { UserMenu } from '@/features/auth/user-menu'
import { AppTitle } from './app-title'
import { visibleNavSections } from './data/sidebar-data'
import { NavGroup } from './nav-group'

/**
 * The shell's sidebar: every section of the registry the signed-in role may reach, in launcher
 * order, plus the account menu. There is no group here (decision D18) — a national administrator, a
 * lecturer and a student walk the same tree and see different entries.
 */
export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const { data: user } = useCurrentUser()
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        {/* The second line names the role, so the shell never claims a group. */}
        <AppTitle subtitle={user ? ROLE_LABELS[user.role] : undefined} />
      </SidebarHeader>
      <SidebarContent>
        {visibleNavSections(user?.role).map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='gap-2'>
        <UserMenu className='w-full justify-start' />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
