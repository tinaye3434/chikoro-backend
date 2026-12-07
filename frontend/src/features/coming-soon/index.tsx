import { Link, useParams } from '@tanstack/react-router'
import { ArrowLeft, Construction } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'

const moduleNames: Record<string, string> = {
  'academic-years': 'Academic Years & Terms',
  attendance: 'Attendance',
  classes: 'Classes',
  courses: 'Courses',
  enrollments: 'Enrollments',
  fees: 'Fee Types & Structures',
  invoices: 'Invoices',
  lecturers: 'Lecturers',
  payments: 'Payments',
  programmes: 'Programmes',
  results: 'Coursework & Exam Results',
  schools: 'Schools',
  'users-and-roles': 'Users & Roles',
}

export function ComingSoonPage() {
  const { module } = useParams({ from: '/_authenticated/$module' })
  const title = moduleNames[module] ?? 'This module'

  return (
    <>
      <Header>
        <span className='text-sm font-medium text-muted-foreground'>
          School Management
        </span>
      </Header>
      <Main className='grid flex-1 place-items-center'>
        <Card className='w-full max-w-lg text-center'>
          <CardHeader className='items-center'>
            <div className='mb-2 rounded-full bg-muted p-3 text-muted-foreground'>
              <Construction className='size-6' aria-hidden='true' />
            </div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>
              This area is planned for the school management system and is not
              available yet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant='outline' asChild>
              <Link to='/'>
                <ArrowLeft />
                Back to dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
