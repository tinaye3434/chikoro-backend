import { Link, type LinkProps } from '@tanstack/react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type ModuleTarget } from '../use-counts'

type KpiCardProps = {
  label: string
  value: number | undefined
  isLoading?: boolean
  isError?: boolean
  /** Drill-down into the list this number counts. */
  to?: NonNullable<LinkProps['to']>
  /** Drill-down into a module that is still a `$module` placeholder. */
  moduleLink?: ModuleTarget
}

/** A single real total. Never renders a number the API did not return. */
export function KpiCard({
  label,
  value,
  isLoading,
  isError,
  to,
  moduleLink,
}: KpiCardProps) {
  const card = (
    <Card
      className={
        to || moduleLink
          ? 'h-full transition-colors hover:bg-accent/40'
          : 'h-full'
      }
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

  if (moduleLink)
    return (
      <Link
        to={`/${moduleLink.group}/$module`}
        params={{ module: moduleLink.slug }}
        className='block rounded-xl focus-visible:outline-none'
      >
        {card}
      </Link>
    )

  if (!to) return card
  return (
    <Link to={to} className='block rounded-xl focus-visible:outline-none'>
      {card}
    </Link>
  )
}
