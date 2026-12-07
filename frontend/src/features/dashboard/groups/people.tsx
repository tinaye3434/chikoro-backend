import { useQuery } from '@tanstack/react-query'
import { BookOpen, ClipboardCheck, GraduationCap } from 'lucide-react'
import { listSchoolOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { CountBarChart } from '../components/count-bar-chart'
import { KpiCard } from '../components/kpi-card'
import { PlannedCard } from '../components/planned-card'
import {
  type CountRequest,
  useCountsByLabel,
  useResourceCounts,
} from '../use-counts'

const PEOPLE_TOTALS: CountRequest[] = [
  { label: 'Students', resource: 'students', to: '/people/students' },
  { label: 'Lecturers', resource: 'lecturers', to: '/people/lecturers' },
]

/** At most this many bars, so the chart stays readable. */
const CHART_SLICE = 8

export function PeopleDashboard() {
  const totals = useResourceCounts(PEOPLE_TOTALS)
  const { data: schools = [] } = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })

  const studentsPerSchool = useCountsByLabel(
    schools.slice(0, CHART_SLICE),
    'students',
    'schoolId'
  )
  const lecturersPerSchool = useCountsByLabel(
    schools.slice(0, CHART_SLICE),
    'lecturers',
    'schoolId'
  )

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          People
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>People</h1>
          <p className='text-muted-foreground'>
            Students and teaching staff per school, plus the coursework areas
            that are still to come.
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
              to={total.to}
            />
          ))}
        </div>

        <div className='mb-6 grid gap-4 lg:grid-cols-2'>
          <CountBarChart
            title='Students per school'
            description='Active student records, grouped by school.'
            data={studentsPerSchool.data}
            isLoading={studentsPerSchool.isLoading}
            isError={studentsPerSchool.isError}
            emptyMessage='Add a school and a student to see this chart.'
          />
          <CountBarChart
            title='Lecturers per school'
            description='Active lecturers, grouped by school.'
            data={lecturersPerSchool.data}
            isLoading={lecturersPerSchool.isLoading}
            isError={lecturersPerSchool.isError}
            emptyMessage='Add a school and a lecturer to see this chart.'
          />
        </div>

        <h2 className='mb-3 text-sm font-semibold tracking-tight text-muted-foreground'>
          Planned in this group
        </h2>
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <PlannedCard
            title='Enrollments'
            description='Place students into class years for a term.'
            icon={ClipboardCheck}
            group='people'
            slug='enrollments'
          />
          <PlannedCard
            title='Attendance'
            description='Track sessions and per-student attendance.'
            icon={GraduationCap}
            group='people'
            slug='attendance'
          />
          <PlannedCard
            title='Results'
            description='Coursework and exam results per student.'
            icon={BookOpen}
            group='people'
            slug='results'
          />
        </div>
      </Main>
    </>
  )
}
