import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { BarDatum } from '../use-counts'

type CountBarChartProps = {
  title: string
  description: string
  data: BarDatum[]
  isLoading: boolean
  isError: boolean
  /** Shown instead of empty bars, e.g. "Create a school first". */
  emptyMessage: string
}

/** Bar chart over counted rows; all values come from `countResource`. */
export function CountBarChart({
  title,
  description,
  data,
  isLoading,
  isError,
  emptyMessage,
}: CountBarChartProps) {
  const hasValues = data.some((datum) => datum.value > 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className='h-64'>
        {isLoading ? (
          <Skeleton className='h-full w-full' />
        ) : isError ? (
          <p className='text-sm text-muted-foreground'>
            This chart could not be loaded.
          </p>
        ) : !hasValues ? (
          <p className='text-sm text-muted-foreground'>{emptyMessage}</p>
        ) : (
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0 }}>
              <XAxis
                dataKey='label'
                stroke='#888888'
                fontSize={12}
                interval={0}
                tickLine={false}
                axisLine={false}
                tickFormatter={shortenLabel}
              />
              <YAxis
                stroke='#888888'
                fontSize={12}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
              />
              <Bar
                dataKey='value'
                fill='currentColor'
                radius={[4, 4, 0, 0]}
                className='fill-primary'
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}

function shortenLabel(value: string) {
  return value.length > 10 ? `${value.slice(0, 9)}…` : value
}
