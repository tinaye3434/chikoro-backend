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
import { type ModuleGroup, visibleNavGroups } from './data/sidebar-data'
import { GroupSwitcher } from './group-switcher'
import { NavGroup } from './nav-group'

/**
 * The group shell's sidebar: only the modules of the active group the signed-in
 * role may reach, plus a switcher that jumps to another group dashboard or back
 * to the launcher, and the account menu (the group shells have no header).
 */
export function AppSidebar({ group }: { group: ModuleGroup }) {
  const { collapsible, variant } = useLayout()
  const { data: user } = useCurrentUser()
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        <AppTitle subtitle={group.title} />
      </SidebarHeader>
      <SidebarContent>
        {visibleNavGroups(group.id, user?.role).map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter className='gap-2'>
        <UserMenu className='w-full justify-start' />
        <GroupSwitcher group={group} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
