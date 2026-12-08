import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  Laptop,
  Moon,
  Sun,
} from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useCurrentUser } from '@/features/auth/queries'
import { moduleGroups, visibleNavGroups } from './layout/data/sidebar-data'
import { ScrollArea } from './ui/scroll-area'

/**
 * Palette over the whole nav registry: one group heading per module group,
 * plus "All groups" to get back to the launcher from anywhere. Entries the
 * signed-in role may not reach are filtered out by `visibleNavGroups`.
 */
export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const { data: user } = useCurrentUser()

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='Type a command or search...' />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading='Navigation'>
            <CommandItem
              value='All groups'
              onSelect={() => runCommand(() => navigate({ to: '/' }))}
            >
              <div className='flex size-4 items-center justify-center'>
                <LayoutGrid className='size-3 text-muted-foreground/80' />
              </div>
              All groups
            </CommandItem>
          </CommandGroup>
          {moduleGroups.map((group) => (
            <CommandGroup key={group.id} heading={group.title}>
              <CommandItem
                value={`${group.title} overview`}
                onSelect={() => runCommand(() => navigate({ to: group.to }))}
              >
                <div className='flex size-4 items-center justify-center'>
                  <ArrowRight className='size-2 text-muted-foreground/80' />
                </div>
                {group.title} overview
              </CommandItem>
              {visibleNavGroups(group.id, user?.role)
                .flatMap((navGroup) => navGroup.items)
                .map((navItem, index) => {
                  if (navItem.url)
                    return (
                      <CommandItem
                        key={`${navItem.url}-${index}`}
                        value={navItem.title}
                        onSelect={() => {
                          runCommand(() => navigate({ to: navItem.url }))
                        }}
                      >
                        <div className='flex size-4 items-center justify-center'>
                          <ArrowRight className='size-2 text-muted-foreground/80' />
                        </div>
                        {navItem.title}
                      </CommandItem>
                    )

                  return navItem.items?.map((subItem, subIndex) => (
                    <CommandItem
                      key={`${navItem.title}-${subItem.url}-${subIndex}`}
                      value={`${navItem.title}-${subItem.url}`}
                      onSelect={() => {
                        runCommand(() => navigate({ to: subItem.url }))
                      }}
                    >
                      <div className='flex size-4 items-center justify-center'>
                        <ArrowRight className='size-2 text-muted-foreground/80' />
                      </div>
                      {navItem.title} <ChevronRight /> {subItem.title}
                    </CommandItem>
                  ))
                })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading='Theme'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun /> <span>Light</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='scale-90' />
              <span>Dark</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop />
              <span>System</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
