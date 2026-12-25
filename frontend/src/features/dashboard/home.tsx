import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  CalendarDays,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react'
import { ROLE_LABELS, type RoleName } from '@/api/auth'
import { fetchRoleDashboard, type RoleDashboard } from '@/api/dashboard'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import {
  moduleGroups,
  moduleShortcuts,
} from '@/components/layout/data/sidebar-data'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCan, useCurrentUser } from '@/features/auth/queries'
import { CountBarChart } from './components/count-bar-chart'

const ROLE_INTRO: Record<RoleName, string> = {
  SUPER_ADMIN: 'System activity and work that needs attention.',
  NATIONAL_ADMIN: 'National activity, calendar and catalogue work.',
  ZONAL_ADMIN: 'Schools in your zone and the work needing follow-up.',
  SCHOOL_ADMIN: 'Your campus at a glance, with the next actions up front.',
  LECTURER: 'Your teaching, attendance and results work.',
  CLASS_REP: 'Your class register and sessions to complete.',
  STUDENT: 'Your programme, results and account information.',
}

const ROLE_SHORTCUTS: Record<RoleName, readonly string[]> = {
  SUPER_ADMIN: ['Users & roles', 'Schools', 'Zones'],
  NATIONAL_ADMIN: ['Academic years & terms', 'Fee types & structures', 'Zones'],
  ZONAL_ADMIN: ['Schools', 'Zones'],
  SCHOOL_ADMIN: ['Enrollments', 'Invoices', 'Payments'],
  LECTURER: ['Courses', 'Attendance', 'Results'],
  CLASS_REP: ['Attendance'],
  STUDENT: ['Results', 'Invoices'],
}

export function HomeDashboard() {
  const { data: user } = useCurrentUser()
  const canMarkRoster = useCan('attendance-records:write')
  const query = useQuery({
    queryKey: [
      'role-dashboard',
      user?.id,
      user?.role,
      user?.school?.id,
      user?.zone?.id,
    ],
    queryFn: fetchRoleDashboard,
    enabled: !!user,
    staleTime: 60_000,
  })
  const data = query.data
  const shortcuts = user
    ? ROLE_SHORTCUTS[user.role].flatMap((title) =>
        moduleGroups
          .flatMap((group) => moduleShortcuts(group.id, user.role))
          .filter((item) => item.title === title)
      )
    : []
  const registerUrl =
    user && canMarkRoster
      ? moduleShortcuts('people', user.role).find(
          (item) => item.title === 'Attendance'
        )?.url
      : undefined

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          Dashboard
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main className='flex-1'>
        <div className='mb-6 flex flex-col gap-5 rounded-2xl border bg-gradient-to-br from-card via-card to-primary/10 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7'>
          <div className='min-w-0 space-y-2'>
            <p className='text-sm font-semibold text-primary'>
              {user ? ROLE_LABELS[user.role] : 'Dashboard'}
            </p>
            <h1 className='text-3xl font-semibold tracking-tight'>
              {data?.scope ?? 'Your dashboard'}
            </h1>
            <p className='text-muted-foreground'>
              {user ? ROLE_INTRO[user.role] : 'Your work at a glance.'}
            </p>
          </div>
          <p className='flex items-center gap-2 self-start rounded-lg border bg-background/65 px-3 py-2 text-sm text-muted-foreground sm:self-end'>
            <CalendarDays className='size-4 shrink-0' aria-hidden='true' />
            {data?.term?.label ??
              (query.isPending ? 'Loading term' : 'No current term')}
          </p>
        </div>

        {query.isPending ? (
          <LoadingDashboard />
        ) : query.isError ? (
          <Card>
            <CardContent className='flex flex-col items-start gap-3 p-6'>
              <p>Dashboard information could not be loaded.</p>
              <Button variant='outline' onClick={() => void query.refetch()}>
                <RefreshCw aria-hidden='true' /> Try again
              </Button>
            </CardContent>
          </Card>
        ) : data ? (
          <div className='space-y-6'>
            {shortcuts.length > 0 &&
              (data.metrics.length > 0 || data.sections.length > 0) && (
                <section aria-label='Quick actions'>
                  <h2 className='mb-3 text-lg font-semibold'>Quick actions</h2>
                  <div className='grid gap-3 sm:grid-cols-3'>
                    {shortcuts.map((item) => (
                      <Link
                        key={item.url}
                        to={item.url as never}
                        search={
                          (user?.role === 'STUDENT'
                            ? { studentId: user.studentId }
                            : undefined) as never
                        }
                        className='group rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
                      >
                        <Card className='h-full transition-colors group-hover:border-primary/50 group-hover:bg-accent/40'>
                          <CardContent className='flex items-center justify-between gap-3 p-4 font-medium'>
                            <span className='flex min-w-0 items-center gap-2'>
                              {item.icon && (
                                <item.icon
                                  className='size-4 shrink-0 text-primary'
                                  aria-hidden='true'
                                />
                              )}
                              {item.title}
                            </span>
                            <ArrowRight
                              className='size-4 text-muted-foreground'
                              aria-hidden='true'
                            />
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

            {data.role === 'SCHOOL_ADMIN' && data.sections.length > 0 && (
              <section aria-label='Needs attention'>
                <h2 className='mb-3 text-lg font-semibold'>Needs attention</h2>
                <SectionList
                  sections={data.sections}
                  registerUrl={registerUrl}
                />
              </section>
            )}

            <section aria-label='Summary'>
              <h2 className='mb-3 text-lg font-semibold'>At a glance</h2>
              <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                {data.metrics.map((metric) => (
                  <Card key={metric.label} className='gap-1 py-4'>
                    <CardHeader className='pb-2'>
                      <CardDescription>{metric.label}</CardDescription>
                      <CardTitle className='text-2xl font-semibold break-words tabular-nums'>
                        {metric.value}
                      </CardTitle>
                    </CardHeader>
                  </Card>
                ))}
              </div>
              {data.metrics.length === 0 && (
                <Card className='sm:col-span-2 lg:col-span-4'>
                  <CardContent className='flex items-center gap-3 text-sm text-muted-foreground'>
                    <LayoutDashboard
                      className='size-5 shrink-0'
                      aria-hidden='true'
                    />
                    No summary information is available yet.
                  </CardContent>
                </Card>
              )}
            </section>

            {data.role !== 'SCHOOL_ADMIN' && (
              <SectionList sections={data.sections} registerUrl={registerUrl} />
            )}
          </div>
        ) : null}
      </Main>
    </>
  )
}

function SectionList({
  sections,
  registerUrl,
}: {
  sections: RoleDashboard['sections']
  registerUrl?: string
}) {
  if (!sections.length) return null
  return (
    <div className='grid gap-4 lg:grid-cols-2'>
      {sections.map((section) => (
        <Card key={section.title}>
          <CardHeader>
            <CardTitle className='text-base'>{section.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <CountBarChart
              data={section.rows.flatMap((row) =>
                typeof row.count === 'number'
                  ? [{ label: row.label, value: row.count }]
                  : []
              )}
            />
            {section.rows.length ? (
              <ul className='divide-y'>
                {section.rows.map((row, index) => {
                  const content = (
                    <>
                      <span className='font-medium'>{row.label}</span>
                      <span className='text-sm text-muted-foreground'>
                        {row.detail}
                      </span>
                    </>
                  )
                  const className =
                    'flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between'
                  return (
                    <li key={`${row.label}-${index}`} className={className}>
                      {row.attendanceSessionId && registerUrl ? (
                        <Link
                          to={registerUrl as never}
                          search={
                            {
                              rosterSessionId: row.attendanceSessionId,
                            } as never
                          }
                          className='flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:justify-between'
                        >
                          {content}
                          <ArrowRight
                            className='size-4 shrink-0 text-primary'
                            aria-hidden='true'
                          />
                        </Link>
                      ) : (
                        content
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className='text-sm text-muted-foreground'>
                {section.emptyMessage}
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function LoadingDashboard() {
  return (
    <div className='space-y-6' aria-label='Loading dashboard'>
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        {[0, 1, 2, 3].map((item) => (
          <Card key={item} className='h-24 animate-pulse bg-muted' />
        ))}
      </div>
      <Card className='h-56 animate-pulse bg-muted' />
    </div>
  )
}
