import { useQuery } from '@tanstack/react-query'
import { listAcademicYearOptions, listSchoolOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { CountBarChart } from '../components/count-bar-chart'
import { KpiCard } from '../components/kpi-card'
import {
  type CountRequest,
  useCountsByLabel,
  useResourceCounts,
} from '../use-counts'

const ACADEMIC_TOTALS: CountRequest[] = [
  { label: 'Schools', resource: 'schools', to: '/academics/schools' },
  { label: 'Programmes', resource: 'programmes', to: '/academics/programmes' },
  { label: 'Courses', resource: 'courses', to: '/academics/courses' },
  {
    label: 'Academic years',
    resource: 'academic-years',
    to: '/academics/academic-years',
  },
  { label: 'Classes', resource: 'school-classes', to: '/academics/classes' },
  {
    label: 'Class years',
    resource: 'class-academic-years',
    to: '/academics/classes/class-years',
  },
  {
    label: 'Course offerings',
    resource: 'class-courses',
    to: '/academics/courses/offerings',
  },
]

/** At most this many bars, so the chart stays readable. */
const CHART_SLICE = 8

export function AcademicsDashboard() {
  const totals = useResourceCounts(ACADEMIC_TOTALS)
  const { data: schools = [] } = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const { data: academicYears = [] } = useQuery({
    queryKey: queryKeys.academicYearOptions,
    queryFn: listAcademicYearOptions,
  })

  const classesPerSchool = useCountsByLabel(
    schools.slice(0, CHART_SLICE),
    'school-classes',
    'schoolId'
  )
  const classYearsPerYear = useCountsByLabel(
    academicYears.slice(0, CHART_SLICE),
    'class-academic-years',
    'academicYearId'
  )

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          Academics
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>Academics</h1>
          <p className='text-muted-foreground'>
            The school catalogue and the academic calendar, counted from the
            live records.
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

        <div className='grid gap-4 lg:grid-cols-2'>
          <CountBarChart
            title='Classes per school'
            description='Active classes, grouped by school.'
            data={classesPerSchool.data}
            isLoading={classesPerSchool.isLoading}
            isError={classesPerSchool.isError}
            emptyMessage='Add a school and a class to see this chart.'
          />
          <CountBarChart
            title='Class years per academic year'
            description='Study years created for each academic year.'
            data={classYearsPerYear.data}
            isLoading={classYearsPerYear.isLoading}
            isError={classYearsPerYear.isError}
            emptyMessage='Add an academic year and a class year to see this chart.'
          />
        </div>
      </Main>
    </>
  )
}
