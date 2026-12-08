import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { RoleName } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import { AdminOnly, PageHeading } from '@/components/crud'

/** The probe answers from the cache, so gating is decided synchronously. */
function renderGated(role: RoleName | null) {
  const client = new QueryClient()
  client.setQueryData(
    queryKeys.currentUser,
    role ? { id: 1, username: 'someone', role } : null
  )
  return render(
    <QueryClientProvider client={client}>
      <PageHeading title='Schools' description='Manage the schools.'>
        <button type='button'>Add school</button>
      </PageHeading>
      <AdminOnly>
        <button type='button'>Delete school</button>
      </AdminOnly>
    </QueryClientProvider>
  )
}

describe('write affordances', () => {
  it('renders them for an administrator', async () => {
    const screen = await renderGated('ADMIN')

    await expect
      .element(screen.getByRole('button', { name: 'Add school' }))
      .toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: 'Delete school' }))
      .toBeInTheDocument()
  })

  it.each(['LECTURER', 'STUDENT', 'GUARDIAN'] as const)(
    'hides them for a %s',
    async (role) => {
      const screen = await renderGated(role)

      // The page itself still renders: reads are open to every session.
      await expect
        .element(screen.getByRole('heading', { name: 'Schools' }))
        .toBeInTheDocument()
      await expect
        .element(screen.getByRole('button', { name: 'Add school' }))
        .not.toBeInTheDocument()
      await expect
        .element(screen.getByRole('button', { name: 'Delete school' }))
        .not.toBeInTheDocument()
    }
  )

  it('hides them when the probe answered "no session"', async () => {
    const screen = await renderGated(null)

    await expect
      .element(screen.getByRole('button', { name: 'Add school' }))
      .not.toBeInTheDocument()
  })
})
