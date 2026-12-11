import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import {
  type ModuleGroup,
  type ModuleGroupId,
  moduleGroups,
  visibleNavGroups,
} from '@/components/layout/data/sidebar-data'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCurrentUser } from '@/features/auth/queries'

/** A group whose every entry the role may not reach is not a card at all. */
function areasFor(
  groupId: ModuleGroupId,
  role: Parameters<typeof visibleNavGroups>[1]
) {
  return visibleNavGroups(groupId, role).reduce(
    (total, section) =>
      total +
      section.items.reduce(
        (count, item) => count + (item.items ? item.items.length : 1),
        0
      ),
    0
  )
}

/**
 * `/` — the home dashboard: one card per group this account can reach, counted from the registry so
 * a student sees three cards and a national administrator four. Static copy only, so the landing page
 * never waits on the API.
 */
export function HomeDashboard() {
  const { data: user } = useCurrentUser()
  const cards = moduleGroups
    .map((group) => ({ group, areas: areasFor(group.id, user?.role) }))
    .filter((card) => card.areas > 0)

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          Home
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main className='flex-1'>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>
            {user ? `Welcome back, ${user.username}` : 'School Management'}
          </h1>
          <p className='text-muted-foreground'>
            Every area this account can reach. The sidebar lists the same
            modules, from the same registry.
          </p>
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          {cards.map(({ group, areas }) => (
            <GroupCard key={group.id} group={group} areas={areas} />
          ))}
        </div>
      </Main>
    </>
  )
}

function GroupCard({ group, areas }: { group: ModuleGroup; areas: number }) {
  return (
    <Link to={group.to} className='group rounded-xl focus-visible:outline-none'>
      <Card className='h-full transition-colors group-hover:border-primary/60 group-hover:bg-accent/40'>
        <CardHeader>
          <div className='mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary'>
            <group.icon className='size-5' aria-hidden='true' />
          </div>
          <CardTitle className='flex items-center gap-2'>
            {group.title}
            <ArrowRight
              className='size-4 text-muted-foreground transition-transform group-hover:translate-x-1'
              aria-hidden='true'
            />
          </CardTitle>
          <CardDescription>{group.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className='text-sm text-muted-foreground'>
            {areas} {areas === 1 ? 'area' : 'areas'}
          </p>
        </CardContent>
      </Card>
    </Link>
  )
}
