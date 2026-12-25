import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import {
  moduleGroupById,
  moduleShortcuts,
  type ModuleGroupId,
} from '@/components/layout/data/sidebar-data'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCurrentUser } from '@/features/auth/queries'

export function ModuleLauncher({ groupId }: { groupId: ModuleGroupId }) {
  const group = moduleGroupById[groupId]
  const role = useCurrentUser().data?.role
  const shortcuts = moduleShortcuts(groupId, role)

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          {group.title}
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>{group.title}</h1>
          <p className='text-muted-foreground'>{group.description}</p>
        </div>
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
          {shortcuts.map((item) => {
            const Icon = item.icon ?? group.icon
            return (
              <Link
                key={String(item.url)}
                to={item.url as never}
                className='group rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
              >
                <Card className='h-full transition-colors group-hover:border-primary/40 group-hover:bg-muted/40'>
                  <CardHeader className='flex flex-row items-start gap-3 space-y-0'>
                    <span className='rounded-lg bg-primary/10 p-2 text-primary'>
                      <Icon className='size-5' />
                    </span>
                    <div className='min-w-0 flex-1'>
                      <CardTitle className='text-base'>{item.title}</CardTitle>
                    </div>
                    <ArrowRight className='size-4 text-muted-foreground transition-transform group-hover:translate-x-1' />
                  </CardHeader>
                </Card>
              </Link>
            )
          })}
        </div>
      </Main>
    </>
  )
}
