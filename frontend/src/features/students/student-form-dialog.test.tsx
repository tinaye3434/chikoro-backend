import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import type { OfficeName, Permission, RoleName } from '@/api/auth'
import { queryKeys } from '@/api/query-keys'
import type { Student } from '@/api/students'
import type { Reference } from '@/api/types'
import { PERSON_INITIAL_PASSWORD } from '@/api/users'
import { StudentFormDialog } from './student-form-dialog'

/**
 * `GET /api/auth/me` answers `school` for a school office and `null` for an office above a school.
 * The dialog reads the probe from the cache, so the campus is known synchronously.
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

/** A stored student row, to open the dialog in edit mode. */
const STUDENT: Student = {
  id: 12,
  resource: 'student',
  fields: {
    firstName: 'Jono',
    surname: 'Smithson',
    email: 'jono.smithson@example.com',
    studentNumber: 'STU-0001',
    address: null,
    phoneNumber: null,
    school: { id: 7, label: 'Other Campus' },
    user: { id: 3, label: 'jsmithson' },
  },
  audit: {
    createdAt: '2026-12-18T08:00:00Z',
    updatedAt: '2026-12-18T08:00:00Z',
    active: true,
  },
}

function renderForm(
  user: ReturnType<typeof signedIn>,
  student: Student | null = null
) {
  const client = new QueryClient()
  client.setQueryData(queryKeys.currentUser, user)
  return render(
    <QueryClientProvider client={client}>
      <StudentFormDialog
        open
        student={student}
        schools={[{ id: 7, label: 'Other Campus' }]}
        onOpenChange={() => {}}
        onSubmit={async () => {}}
      />
    </QueryClientProvider>
  )
}

describe('student form campus', () => {
  it('shows the campus of a school office and offers no school picker', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' })
    )

    await expect.element(screen.getByText('Demo Campus')).toBeInTheDocument()
    await expect
      .element(screen.getByText('Your office writes its own campus.'))
      .toBeInTheDocument()
    // The picker is only for an office without a campus of its own (D19).
    await expect
      .element(screen.getByText('Select a school'))
      .not.toBeInTheDocument()
  })

  it('asks an office above a school which campus the student goes to', async () => {
    const screen = await renderForm(signedIn('SUPER_ADMIN', 'SYSTEM', null))

    await expect
      .element(screen.getByText('Select a school'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Your office writes its own campus.'))
      .not.toBeInTheDocument()
  })
})

describe('student form sign-in account', () => {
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

  it('names the account the student already signs in with', async () => {
    const screen = await renderForm(
      signedIn('SCHOOL_ADMIN', 'SCHOOL', { id: 1, label: 'Demo Campus' }),
      STUDENT
    )

    await expect.element(screen.getByText('jsmithson')).toBeInTheDocument()
    // No second account, no initial password: the edit only renames the record.
    await expect
      .element(screen.getByText(PERSON_INITIAL_PASSWORD))
      .not.toBeInTheDocument()
  })
})
