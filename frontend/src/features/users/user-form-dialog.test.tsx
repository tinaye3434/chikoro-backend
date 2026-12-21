import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import type { OfficeName, Permission, RoleName } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import type { Reference } from '@/api/types'
import { UserFormDialog } from './user-form-dialog'

const ROLES: Reference[] = [{ id: 2, label: 'LECTURER' }]

/**
 * The scope field of the user form follows the role's office (`ROLE_OFFICES`) and, for a school
 * office, the campus of the session (`GET /api/auth/me` → `school`): a school office's accounts are
 * its own campus, so it never picks one (D19).
 */
function signedIn(
  role: RoleName,
  office: OfficeName,
  school: Reference | null
) {
  return {
    id: 1,
    username: 'someone',
    role,
    office,
    zone: null,
    school,
    studentId: null,
    staffId: null,
    classRepOf: [],
    permissions: [] as Permission[],
    provisionableRoles: [],
  }
}

async function renderForm(user: ReturnType<typeof signedIn>) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.currentUser, user)
  const screen = await render(
    <QueryClientProvider client={client}>
      <UserFormDialog
        open
        user={null}
        roles={ROLES}
        zones={[{ id: 5, label: 'Demo Zone' }]}
        schools={[{ id: 7, label: 'Other Campus' }]}
        provisionableRoles={['LECTURER', 'CLASS_REP', 'STUDENT']}
        onOpenChange={() => {}}
        onSubmit={async () => {}}
      />
    </QueryClientProvider>
  )
  // Nothing is scoped until a role is chosen; LECTURER is a school-level role.
  await userEvent.click(screen.getByRole('combobox', { name: 'Role' }))
  await userEvent.click(screen.getByRole('option', { name: 'Lecturer' }))
  return screen
}

describe('user form scope', () => {
  it('shows the campus of a school office and offers no school picker', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' })
    )

    await expect.element(screen.getByText('Demo Campus')).toBeInTheDocument()
    await expect
      .element(screen.getByText('Your office provisions its own campus.'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Select a school'))
      .not.toBeInTheDocument()
  })

  it('asks an office above a school which campus a school-level account joins', async () => {
    const screen = await renderForm(signedIn('SUPER_ADMIN', 'SYSTEM', null))

    await expect
      .element(screen.getByText('Select a school'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Your office provisions its own campus.'))
      .not.toBeInTheDocument()
  })
})
