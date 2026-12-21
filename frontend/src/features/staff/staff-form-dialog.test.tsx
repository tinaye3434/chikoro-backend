import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { OfficeName, Permission, RoleName } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import type { Staff } from '@/api/staff'
import type { Reference } from '@/api/types'
import { PERSON_INITIAL_PASSWORD } from '@/api/users'
import { StaffFormDialog } from './staff-form-dialog'

/**
 * D22: a staff record gets its sign-in account from the server - first initial + surname, the
 * shared initial password, the `LECTURER` role - so the form has no account picker at all. The
 * campus follows the same session rule as the students (D19).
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

/** A stored staff row, to open the dialog in edit mode. */
const STAFF: Staff = {
  id: 9,
  resource: 'staff',
  fields: {
    firstName: 'Kwanele',
    lastName: 'Ndlovu',
    gender: 'F',
    email: 'kwanele.ndlovu@example.com',
    phoneNumber: null,
    type: 'ACCOUNTANT',
    user: { id: 4, label: 'kndlovu' },
    school: { id: 7, label: 'Other Campus' },
  },
  audit: {
    createdAt: '2026-12-18T08:00:00Z',
    updatedAt: '2026-12-18T08:00:00Z',
    active: true,
  },
}

function renderForm(
  user: ReturnType<typeof signedIn>,
  staff: Staff | null = null
) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.currentUser, user)
  return render(
    <QueryClientProvider client={client}>
      <StaffFormDialog
        open
        staff={staff}
        schools={[{ id: 7, label: 'Other Campus' }]}
        onOpenChange={() => {}}
        onSubmit={async () => {}}
      />
    </QueryClientProvider>
  )
}

describe('staff form sign-in account', () => {
  it('creates the account with the record and offers no account picker', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' })
    )

    await expect
      .element(screen.getByText(PERSON_INITIAL_PASSWORD))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('User account'))
      .not.toBeInTheDocument()
    await expect
      .element(screen.getByText('Select a user'))
      .not.toBeInTheDocument()
  })

  it('names the account the person already signs in with', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' }),
      STAFF
    )

    await expect.element(screen.getByText('kndlovu')).toBeInTheDocument()
    await expect
      .element(screen.getByText(PERSON_INITIAL_PASSWORD))
      .not.toBeInTheDocument()
  })
})

describe('staff form campus', () => {
  it('shows the campus of a school office and offers no school picker', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' })
    )

    await expect.element(screen.getByText('Demo Campus')).toBeInTheDocument()
    await expect
      .element(screen.getByText('Your office writes its own campus.'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Select a school'))
      .not.toBeInTheDocument()
  })
})
