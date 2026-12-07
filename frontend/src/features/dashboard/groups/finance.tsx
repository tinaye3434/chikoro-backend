import { useQuery } from '@tanstack/react-query'
import { Receipt, Wallet } from 'lucide-react'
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

const FINANCE_TOTALS: CountRequest[] = [
  {
    label: 'Fee types',
    resource: 'fee-types',
    moduleLink: { group: 'finance', slug: 'fees' },
  },
  {
    label: 'Fee structures',
    resource: 'fee-structures',
    moduleLink: { group: 'finance', slug: 'fees' },
  },
]

/** At most this many bars, so the chart stays readable. */
const CHART_SLICE = 8

export function FinanceDashboard() {
  const totals = useResourceCounts(FINANCE_TOTALS)
  const { data: schools = [] } = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })

  const feeStructuresPerSchool = useCountsByLabel(
    schools.slice(0, CHART_SLICE),
    'fee-structures',
    'schoolId'
  )

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          Finance
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 space-y-1'>
          <h1 className='text-2xl font-bold tracking-tight'>Finance</h1>
          <p className='text-muted-foreground'>
            The billing catalogue as it stands today; invoices and payments are
            still to be built.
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
              moduleLink={total.moduleLink}
            />
          ))}
        </div>

        <div className='mb-6 grid gap-4 lg:grid-cols-2'>
          <CountBarChart
            title='Fee structures per school'
            description='Fee structures configured for each school.'
            data={feeStructuresPerSchool.data}
            isLoading={feeStructuresPerSchool.isLoading}
            isError={feeStructuresPerSchool.isError}
            emptyMessage='Add a school and a fee structure to see this chart.'
          />
        </div>

        <h2 className='mb-3 text-sm font-semibold tracking-tight text-muted-foreground'>
          Planned in this group
        </h2>
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <PlannedCard
            title='Invoices'
            description='Bill students per term from the fee structures.'
            icon={Receipt}
            group='finance'
            slug='invoices'
          />
          <PlannedCard
            title='Payments'
            description='Record payments against invoices.'
            icon={Wallet}
            group='finance'
            slug='payments'
          />
        </div>
      </Main>
    </>
  )
}
