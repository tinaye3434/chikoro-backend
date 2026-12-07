import { Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, GraduationCap, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

export function Dashboard() {
  return (
    <>
      <Header>
        <div className='me-auto text-sm font-medium text-muted-foreground'>
          School overview
        </div>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>Dashboard</h1>
          <p className='text-muted-foreground'>
            Manage the day-to-day work of your school from one place.
          </p>
        </div>

        <Card className='mb-6 overflow-hidden'>
          <CardHeader className='gap-4 sm:flex-row sm:items-center sm:justify-between'>
            <div className='space-y-1'>
              <CardTitle>Welcome to School Management</CardTitle>
              <CardDescription>
                Start by setting up student records. More school workflows will
                be added as the system grows.
              </CardDescription>
            </div>
            <Button asChild>
              <Link
                to='/students'
                search={{ page: 0, size: 20, sort: 'studentNumber,asc' }}
              >
                Open Students
                <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
        </Card>

        <div className='grid gap-4 md:grid-cols-3'>
          <ModuleCard
            title='Students'
            description='Maintain student profiles and school records.'
            icon={GraduationCap}
            to='/students'
            action='Manage students'
          />
          <ModuleCard
            title='Academic management'
            description='Set up programmes, classes, courses, and terms.'
            icon={BookOpen}
            to='/programmes'
            action='Explore academics'
          />
          <ModuleCard
            title='Finance'
            description='Keep fee structures, invoices, and payments together.'
            icon={Wallet}
            to='/invoices'
            action='Explore finance'
          />
        </div>
      </Main>
    </>
  )
}

function ModuleCard({
  title,
  description,
  icon: Icon,
  to,
  action,
}: {
  title: string
  description: string
  icon: typeof GraduationCap
  to: '/students' | '/programmes' | '/invoices'
  action: string
}) {
  return (
    <Card>
      <CardHeader>
        <Icon className='mb-1 size-5 text-primary' aria-hidden='true' />
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant='outline' size='sm' asChild>
          {to === '/students' ? (
            <Link
              to='/students'
              search={{ page: 0, size: 20, sort: 'studentNumber,asc' }}
            >
              {action}
              <ArrowRight />
            </Link>
          ) : (
            <Link to='/$module' params={{ module: to.slice(1) }}>
              {action}
              <ArrowRight />
            </Link>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
