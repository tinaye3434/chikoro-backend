import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { OfficeName, Permission, RoleName } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import { Can, PageHeading } from '@/components/crud'

/**
 * The probe answers from the cache, so gating is decided synchronously. The
 * permissions are the server's (`RoleEnum.permissions()`); a role's office only
 * decides what it is called.
 */
function signedIn(
  role: RoleName,
  office: OfficeName,
  permissions: Permission[]
) {
  return {
    id: 1,
    username: 'someone',
    role,
    office,
    zone: null,
    school: null,
    studentId: null,
    lecturerId: null,
    classRepOf: [],
    permissions,
    provisionableRoles: [],
  }
}

function renderGated(user: ReturnType<typeof signedIn> | null) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.currentUser, user)
  return render(
    <QueryClientProvider client={client}>
      <PageHeading
        title='Schools'
        description='Manage the schools.'
        permission='schools:write'
      >
        <Can permission='schools:write'>
          <button type='button'>Add school</button>
        </Can>
      </PageHeading>
      <Can permission='schools:write'>
        <button type='button'>Delete school</button>
      </Can>
    </QueryClientProvider>
  )
}

/** A page whose writer is not the school office: a lecturer owns the marks. */
function renderResultsPage(user: ReturnType<typeof signedIn>) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.currentUser, user)
  return render(
    <QueryClientProvider client={client}>
      <PageHeading title='Results' permission='results:write'>
        <button type='button'>Add result</button>
      </PageHeading>
    </QueryClientProvider>
  )
}

describe('write affordances', () => {
  it('renders them for the office that writes this resource', async () => {
    const screen = await renderGated(
      signedIn('ZONAL_ADMIN', 'ZONAL', ['schools:write'])
    )

    await expect
      .element(screen.getByRole('button', { name: 'Add school' }))
      .toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: 'Delete school' }))
      .toBeInTheDocument()
  })

  it('hides them for another office that may write, but not here', async () => {
    const screen = await renderGated(
      signedIn('NATIONAL_ADMIN', 'NATIONAL', ['catalogue:write', 'zones:write'])
    )

    await expect
      .element(screen.getByRole('heading', { name: 'Schools' }))
      .toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: 'Add school' }))
      .not.toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: 'Delete school' }))
      .not.toBeInTheDocument()
  })

  it.each(['LECTURER', 'CLASS_REP', 'STUDENT'] as const)(
    'hides them for a %s',
    async (role) => {
      const screen = await renderGated(signedIn(role, 'SCHOOL', []))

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

  it('gates a page heading on its own area, so a lecturer keeps its "Add …"', async () => {
    // A lecturer writes the marks and the register — and nothing else.
    const screen = await renderResultsPage(
      signedIn('LECTURER', 'SCHOOL', [
        'results:write',
        'attendance-sessions:write',
        'attendance-records:write',
      ])
    )

    await expect
      .element(screen.getByRole('button', { name: 'Add result' }))
      .toBeInTheDocument()
  })

  it('hides the marks button from the office that lost the marks', async () => {
    const screen = await renderResultsPage(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', ['school-data:write'])
    )

    await expect
      .element(screen.getByRole('heading', { name: 'Results' }))
      .toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: 'Add result' }))
      .not.toBeInTheDocument()
  })
})
