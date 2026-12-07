import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

type ListErrorProps = {
  title: string
  message: string
  onRetry: () => void
}

/** Error state for a list query: the normalised API message plus a retry. */
export function ListError({ title, message, onRetry }: ListErrorProps) {
  return (
    <div className='rounded-md border border-destructive/30 bg-destructive/5 p-6 text-sm'>
      <p className='font-medium text-destructive'>{title}</p>
      <p className='mt-1 text-muted-foreground'>{message}</p>
      <Button className='mt-4' variant='outline' onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

/** Pending state for a list query: one skeleton bar per expected row. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className='space-y-3'>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className='h-12 w-full' />
      ))}
    </div>
  )
}

/** Empty state rendered inside a table cell. */
export function ListEmpty({ message }: { message: string }) {
  return (
    <p className='h-28 content-center text-center text-sm text-muted-foreground'>
      {message}
    </p>
  )
}
