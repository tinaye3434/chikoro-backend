import { Link } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { navByGroup } from '@/components/layout/data/sidebar-data'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { KpiCard } from '../components/kpi-card'
import { PlannedCard } from '../components/planned-card'
import { type CountRequest, useResourceCounts } from '../use-counts'

const SYSTEM_TOTALS: CountRequest[] = [
  { label: 'Users', resource: 'users' },
  { label: 'Roles', resource: 'roles' },
]

/** Settings pages, read from the nav registry so this list cannot drift. */
const SETTINGS_LINKS = navByGroup.system
  .flatMap((section) => section.items)
  .flatMap((item) => item.items ?? [])

export function SystemDashboard() {
  const totals = useResourceCounts(SYSTEM_TOTALS)

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          System
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>System</h1>
          <p className='text-muted-foreground'>
            Accounts, access and the workspace preferences that apply to every
            group.
          </p>
        </div>

        <div className='mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {totals.map((total) => (
            <KpiCard
              key={total.label}
              label={total.label}
              value={total.value}
              isLoading={total.isLoading}
              isError={total.isError}
            />
          ))}
        </div>

        <div className='mb-6 grid gap-4'>
          <Card>
            <CardHeader>
              <CardTitle>Workspace settings</CardTitle>
              <CardDescription>
                Profile, account, appearance, notifications and display.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className='grid gap-2 sm:grid-cols-2 lg:grid-cols-3'>
                {SETTINGS_LINKS.map((item) => (
                  <li key={String(item.url)}>
                    <Link
                      to={item.url}
                      className='text-sm font-medium text-primary hover:underline'
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to='/system/help-center'
                    className='text-sm font-medium text-primary hover:underline'
                  >
                    Help center
                  </Link>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <h2 className='mb-3 text-sm font-semibold tracking-tight text-muted-foreground'>
          Planned in this group
        </h2>
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <PlannedCard
            title='Users & roles'
            description='Manage staff accounts and what each role may reach.'
            icon={Users}
            group='system'
            slug='users-and-roles'
          />
        </div>
      </Main>
    </>
  )
}
