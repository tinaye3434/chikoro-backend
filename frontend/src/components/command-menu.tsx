import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChevronRight, Home, Laptop, Moon, Sun } from 'lucide-react'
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
import { visibleNavSections } from './layout/data/sidebar-data'
import { ScrollArea } from './ui/scroll-area'

/**
 * Palette over the whole nav registry: one heading per sidebar section (`visibleNavSections`), so it
 * lists exactly what the sidebar lists and nothing else. Entries the signed-in role may not reach are
 * filtered out there — the palette keeps no module list of its own.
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
              value='Home'
              onSelect={() => runCommand(() => navigate({ to: '/' }))}
            >
              <div className='flex size-4 items-center justify-center'>
                <Home className='size-3 text-muted-foreground/80' />
              </div>
              Home
            </CommandItem>
          </CommandGroup>
          {visibleNavSections(user?.role).map((section) => (
            <CommandGroup key={section.title} heading={section.title}>
              {section.items.flatMap((navItem, index) => {
                if (navItem.url)
                  return [
                    <CommandItem
                      key={`${navItem.url}-${index}`}
                      value={navItem.title}
                      onSelect={() => {
                        runCommand(() => navigate({ to: navItem.url }))
                      }}
                    >
                      <div className='flex size-4 items-center justify-center'>
                        <ChevronRight className='size-2 text-muted-foreground/80' />
                      </div>
                      {navItem.title}
                    </CommandItem>,
                  ]

                return (navItem.items ?? []).map((subItem, subIndex) => (
                  <CommandItem
                    key={`${navItem.title}-${subItem.url}-${subIndex}`}
                    value={`${navItem.title}-${subItem.url}`}
                    onSelect={() => {
                      runCommand(() => navigate({ to: subItem.url }))
                    }}
                  >
                    <div className='flex size-4 items-center justify-center'>
                      <ChevronRight className='size-2 text-muted-foreground/80' />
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
