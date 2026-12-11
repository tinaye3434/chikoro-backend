import type { ReactNode } from 'react'
import type { Permission } from '@/api/auth'
import { useCan } from '@/features/auth/queries'

type PageHeadingProps = {
  title: string
  description?: string
  /**
   * The write area this page's "Add …" belongs to (`RoleEnum.permissions()`,
   * `specs/10-api-contract.md` §7). Every page names its own area, so the seven
   * roles get exactly the buttons of the columns they write: a lecturer sees
   * "Add result" on `/people/results` and none on `/finance/invoices`, and the
   * school office sees neither (it lost the marks).
   */
  permission: Permission
  children?: ReactNode
}

/** Title block at the top of a module page: `<Header>` → `<Main>` → heading → `<Card>`. */
export function PageHeading({
  title,
  description,
  permission,
  children,
}: PageHeadingProps) {
  const canWrite = useCan(permission)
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
