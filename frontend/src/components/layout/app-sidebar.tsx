import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { AppTitle } from './app-title'
import { type ModuleGroup, navByGroup } from './data/sidebar-data'
import { GroupSwitcher } from './group-switcher'
import { NavGroup } from './nav-group'

/**
 * The group shell's sidebar: only the modules of the active group, plus a
 * switcher that jumps to another group dashboard or back to the launcher.
 */
export function AppSidebar({ group }: { group: ModuleGroup }) {
  const { collapsible, variant } = useLayout()
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        <AppTitle subtitle={group.title} />
      </SidebarHeader>
      <SidebarContent>
        {navByGroup[group.id].map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <GroupSwitcher group={group} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
