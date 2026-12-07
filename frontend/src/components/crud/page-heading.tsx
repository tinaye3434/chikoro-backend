import type { ReactNode } from 'react'

type PageHeadingProps = {
  title: string
  description?: string
  children?: ReactNode
}

/** Title block at the top of a module page: `<Header>` → `<Main>` → heading → `<Card>`. */
export function PageHeading({
  title,
  description,
  children,
}: PageHeadingProps) {
  return (
    <div className='mb-6 flex flex-wrap items-start justify-between gap-4'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        {description ? (
          <p className='text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  )
}
