import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page } from 'vitest/browser'
import type { Permission, RoleName } from '@/api/auth'
import { fetchRoleDashboard, type RoleDashboard } from '@/api/dashboard'
import { queryKeys } from '@/api/query-keys'
import { HomeDashboard } from './home'

vi.mock('@/api/dashboard', () => ({ fetchRoleDashboard: vi.fn() }))
vi.mock('@/components/layout/header', () => ({
  Header: ({ children }: { children: ReactNode }) => (
    <header>{children}</header>
  ),
}))
vi.mock('@/components/config-drawer', () => ({ ConfigDrawer: () => null }))
vi.mock('@/components/search', () => ({ Search: () => null }))
vi.mock('@/components/theme-switch', () => ({ ThemeSwitch: () => null }))
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({
    to,
    search,
    children,
  }: {
    to: string
    search?: Record<string, number>
    children: ReactNode
  }) => (
    <a
      href={
        search
          ? `${to}?${new URLSearchParams(Object.entries(search).map(([k, v]) => [k, String(v)]))}`
          : to
      }
    >
      {children}
    </a>
  ),
}))

function dashboardFor(role: RoleName, permissions: Permission[] = []) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  client.setQueryData(queryKeys.currentUser, {
    id: 11,
    role,
    school: { id: 4, label: 'Central Campus' },
    studentId: role === 'STUDENT' ? 71 : null,
    permissions,
  })
  return render(
    <QueryClientProvider client={client}>
      <HomeDashboard />
    </QueryClientProvider>
  )
}

const school: RoleDashboard = {
  role: 'SCHOOL_ADMIN',
  scope: 'Central Campus',
  term: { id: 2, label: 'Term 2 · 2026' },
  metrics: [{ label: 'Active students', value: '105' }],
  sections: [
    {
      title: 'Progression reviews',
      emptyMessage: 'No progression decisions need review',
      rows: [{ label: 'Nyasha Moyo', detail: 'Review required' }],
    },
  ],
}

describe('role dashboard home', () => {
  beforeEach(() => vi.resetAllMocks())

  it('shows campus actions and follow-up before school totals', async () => {
    vi.mocked(fetchRoleDashboard).mockResolvedValue(school)
    const screen = await dashboardFor('SCHOOL_ADMIN', ['school-data:write'])
    await expect
      .element(screen.getByRole('heading', { name: 'Central Campus' }))
      .toBeVisible()
    await expect
      .element(screen.getByRole('link', { name: 'Enrollments' }))
      .toHaveAttribute('href', '/people/enrollments')
    await expect.element(screen.getByText('Nyasha Moyo')).toBeVisible()
    const headings = Array.from(
      document.querySelectorAll('main h2'),
      (heading) => heading.textContent
    )
    expect(headings.indexOf('Needs attention')).toBeLessThan(
      headings.indexOf('At a glance')
    )
  })

  it('links an assigned representative to the specific incomplete register', async () => {
    vi.mocked(fetchRoleDashboard).mockResolvedValue({
      role: 'CLASS_REP',
      scope: 'Central Campus',
      term: school.term,
      metrics: [{ label: 'Current class', value: 'Class 6A' }],
      sections: [
        {
          title: 'Registers to complete',
          emptyMessage: 'All scheduled registers are up to date',
          rows: [
            {
              label: 'Mathematics',
              detail: '2 unmarked',
              attendanceSessionId: 9,
            },
          ],
        },
      ],
    })
    const screen = await dashboardFor('CLASS_REP', ['attendance-records:write'])
    await expect
      .element(screen.getByRole('link', { name: /Mathematics/ }))
      .toHaveAttribute('href', '/people/attendance?rosterSessionId=9')
    await expect
      .element(screen.getByRole('link', { name: 'Invoices' }))
      .not.toBeInTheDocument()
  })

  it('has a retry state and an empty state with no scoped shortcuts', async () => {
    vi.mocked(fetchRoleDashboard)
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue({
        role: 'STUDENT',
        scope: 'No student profile assigned',
        term: null,
        metrics: [],
        sections: [],
      })
    const screen = await dashboardFor('STUDENT')
    await screen.getByRole('button', { name: 'Try again' }).click()
    await expect
      .element(screen.getByText('No summary information is available yet.'))
      .toBeVisible()
    await expect.element(screen.getByText('No current term')).toBeVisible()
    await expect
      .element(screen.getByRole('link', { name: 'Results' }))
      .not.toBeInTheDocument()
  })

  it('lays out campus actions on desktop and stacks them in mobile dark mode', async () => {
    vi.mocked(fetchRoleDashboard).mockResolvedValue(school)
    const root = document.documentElement
    const previousViewport = [window.innerWidth, window.innerHeight] as const
    const wasDark = root.classList.contains('dark')
    try {
      root.classList.remove('dark')
      await page.viewport(1280, 800)
      const screen = await dashboardFor('SCHOOL_ADMIN', ['school-data:write'])
      await expect
        .element(screen.getByRole('link', { name: 'Payments' }))
        .toBeVisible()
      const actions = document.querySelectorAll(
        'section[aria-label="Quick actions"] a'
      )
      const first = actions[0]
      const last = actions[2]
      expect(first.getBoundingClientRect().top).toBe(
        last.getBoundingClientRect().top
      )
      const light = getComputedStyle(root).getPropertyValue('--background')
      root.classList.add('dark')
      await page.viewport(390, 740)
      expect(first.getBoundingClientRect().top).toBeLessThan(
        last.getBoundingClientRect().top
      )
      expect(document.querySelector('main')?.scrollWidth).toBeLessThanOrEqual(
        390
      )
      expect(getComputedStyle(root).getPropertyValue('--background')).not.toBe(
        light
      )
    } finally {
      root.classList.toggle('dark', wasDark)
      await page.viewport(...previousViewport)
    }
  })
})
