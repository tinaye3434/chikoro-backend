import { Link } from '@tanstack/react-router'
import { ChevronsUpDown, LayoutGrid } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { type ModuleGroup, moduleGroups } from './data/sidebar-data'

/**
 * Sidebar footer control: the current group on the trigger, every other group
 * plus "All groups" in the menu, so a group switch never needs the launcher.
 */
export function GroupSwitcher({ group }: { group: ModuleGroup }) {
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size='lg'
              className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
            >
              <div className='flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground'>
                <group.icon className='size-4' />
              </div>
              <div className='grid flex-1 text-start text-sm leading-tight'>
                <span className='truncate font-semibold'>{group.title}</span>
                <span className='truncate text-xs text-muted-foreground'>
                  Switch group
                </span>
              </div>
              <ChevronsUpDown className='ms-auto' />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
            align='start'
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
          >
            <DropdownMenuLabel className='text-xs text-muted-foreground'>
              Groups
            </DropdownMenuLabel>
            {moduleGroups
              .filter((candidate) => candidate.id !== group.id)
              .map((candidate) => (
                <DropdownMenuItem key={candidate.id} asChild>
                  <Link
                    to={candidate.to}
                    onClick={() => setOpenMobile(false)}
                    className='gap-2 p-2'
                  >
                    <div className='flex size-6 items-center justify-center rounded-sm border'>
                      <candidate.icon className='size-4 shrink-0' />
                    </div>
                    {candidate.title}
                  </Link>
                </DropdownMenuItem>
              ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link
                to='/'
                onClick={() => setOpenMobile(false)}
                className='gap-2 p-2'
              >
                <div className='flex size-6 items-center justify-center rounded-md border bg-background'>
                  <LayoutGrid className='size-4' />
                </div>
                <span className='font-medium text-muted-foreground'>
                  All groups
                </span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
