import type { ReactNode } from 'react'
import { useCanWrite } from '@/features/auth/queries'

type PageHeadingProps = {
  title: string
  description?: string
  /**
   * The page's write affordances — in practice the "Add …" button. It is hidden
   * for every role but `ADMIN`, because the API refuses those writes anyway
   * (`specs/10-api-contract.md` §7).
   */
  children?: ReactNode
}

/** Title block at the top of a module page: `<Header>` → `<Main>` → heading → `<Card>`. */
export function PageHeading({
  title,
  description,
  children,
}: PageHeadingProps) {
  const canWrite = useCanWrite()
  return (
    <div className='mb-6 flex flex-wrap items-start justify-between gap-4'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        {description ? (
          <p className='text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      {canWrite ? children : null}
    </div>
  )
}
