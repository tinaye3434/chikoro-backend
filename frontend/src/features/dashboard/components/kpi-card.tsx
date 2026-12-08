import { Link, type LinkProps } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

type KpiCardProps = {
  label: string
  value: number | undefined
  isLoading?: boolean
  isError?: boolean
  /** Drill-down into the list this number counts. */
  to?: NonNullable<LinkProps['to']>
}

/** A single real total. Never renders a number the API did not return. */
export function KpiCard({
  label,
  value,
  isLoading,
  isError,
  to,
}: KpiCardProps) {
  const card = (
    <Card
      className={to ? 'h-full transition-colors hover:bg-accent/40' : 'h-full'}
    >
      <CardHeader className='pb-2'>
        <CardTitle className='text-sm font-medium text-muted-foreground'>
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className='h-8 w-16' />
        ) : (
          <span className='text-2xl font-bold tracking-tight'>
            {isError || value === undefined ? '—' : value.toLocaleString()}
          </span>
        )}
      </CardContent>
    </Card>
  )

  if (!to) return card
  return (
    <Link to={to} className='block rounded-xl focus-visible:outline-none'>
      {card}
    </Link>
  )
}
