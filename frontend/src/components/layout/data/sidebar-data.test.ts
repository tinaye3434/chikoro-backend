import { describe, expect, it } from 'vitest'
import { OFFICE_ROLES, ROLE_NAMES, type RoleName } from '@/api/auth'
import {
  moduleGroupById,
  moduleGroups,
  moduleTitle,
  moduleShortcuts,
  navByGroup,
  visibleNavGroups,
  visibleNavSections,
} from './sidebar-data'

/** Every URL in the registry, flattened out of the sidebar sections. */
function registeredUrls() {
  return urlEntries().map((entry) => entry.url)
}

/** Every `{ title, url }` pair in the registry, whatever its nesting depth. */
function urlEntries() {
  return moduleGroups.flatMap((group) =>
    navByGroup[group.id].flatMap((section) =>
      section.items.flatMap((item) =>
        item.items
          ? item.items.map((subItem) => ({
              title: subItem.title,
              url: String(subItem.url),
            }))
          : [{ title: item.title, url: String(item.url) }]
      )
    )
  )
}

describe('sidebar-data module registry', () => {
  it('declares every group once, with a dashboard on its own URL prefix', () => {
    const ids = moduleGroups.map((group) => group.id)

    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.keys(moduleGroupById).sort()).toEqual([...ids].sort())

    for (const group of moduleGroups) {
      expect(group.to).toBe(`/${group.id}`)
      expect(group.title).not.toBe('')
      expect(group.description).not.toBe('')
      expect(group.icon).toBeTruthy()
      expect(moduleGroupById[group.id]).toBe(group)
    }
  })

  it('keeps every module URL inside its own group prefix', () => {
    for (const group of moduleGroups) {
      const sections = navByGroup[group.id]
      expect(sections.length).toBeGreaterThan(0)

      const urls = sections.flatMap((section) =>
        section.items.flatMap((item) =>
          item.items
            ? item.items.map((subItem) => String(subItem.url))
            : [String(item.url)]
        )
      )
      expect(urls.length).toBeGreaterThan(0)
      for (const url of urls) {
        expect(url.startsWith(`/${group.id}/`)).toBe(true)
      }
    }
  })

  it('never registers the same URL twice', () => {
    const urls = registeredUrls()
    expect(new Set(urls).size).toBe(urls.length)
  })

  it('resolves the $module title from the registry', () => {
    expect(moduleTitle('people', 'enrollments')).toBe('Enrollments')
    expect(moduleTitle('system', 'users-and-roles')).toBe('Users & roles')
    expect(moduleTitle('finance', 'invoices')).toBe('Invoices')
    expect(moduleTitle('academics', 'nonsense')).toBeUndefined()
  })
})

describe('visibleNavGroups', () => {
  /** Every URL one role can reach, across all four groups. */
  function urlsFor(role: RoleName | undefined) {
    return moduleGroups.flatMap((group) =>
      visibleNavGroups(group.id, role).flatMap((section) =>
        section.items.flatMap((item) =>
          item.items
            ? item.items.map((subItem) => String(subItem.url))
            : [String(item.url)]
        )
      )
    )
  }

  it('shows the three offices above a school every registered URL', () => {
    const seniorOffices = OFFICE_ROLES.filter((role) => role !== 'SCHOOL_ADMIN')
    expect(seniorOffices).toHaveLength(3)

    for (const role of seniorOffices) {
      expect(urlsFor(role).sort()).toEqual([...registeredUrls()].sort())
    }
  })

  it("gives the school office its own school's screens, not the national catalogue", () => {
    const schoolAdmin = urlsFor('SCHOOL_ADMIN')

    // Classes under Academic setup, Invoices + Payments under Billing, and the people, users,
    // import, help and settings screens it shares with the offices above it.
    expect(schoolAdmin.sort()).toEqual(
      [
        '/academics/classes',
        '/people/students',
        '/people/staff',
        '/people/enrollments',
        '/people/attendance',
        '/people/results',
        '/finance/invoices',
        '/finance/payments',
        '/system/users-and-roles',
        '/system/imports',
        '/system/help-center',
        '/system/settings',
        '/system/settings/account',
        '/system/settings/appearance',
        '/system/settings/notifications',
        '/system/settings/display',
      ].sort()
    )
    // The national catalogue and the price list are not the school office's screens.
    expect(schoolAdmin).not.toContain('/academics/zones')
    expect(schoolAdmin).not.toContain('/academics/schools')
    expect(schoolAdmin).not.toContain('/academics/programmes')
    expect(schoolAdmin).not.toContain('/academics/courses')
    expect(schoolAdmin).not.toContain('/academics/academic-years')
    expect(schoolAdmin).not.toContain('/finance/fees')
  })

  it('shows everything while the probe has not answered yet', () => {
    // A `undefined` role is "unknown", not "nobody": the guard owns that case, and
    // flickering the admin's own entries would be worse than a moment of extra nav.
    expect(urlsFor(undefined).sort()).toEqual([...registeredUrls()].sort())
  })

  it('keeps the office-only screens away from the three school roles', () => {
    for (const role of ['LECTURER', 'CLASS_REP', 'STUDENT'] as const) {
      expect(urlsFor(role)).not.toContain('/system/users-and-roles')
      expect(urlsFor(role)).not.toContain('/system/imports')
      // The rest of the group survives, so the sidebar is not emptied.
      expect(urlsFor(role)).toContain('/system/help-center')
      expect(urlsFor(role)).toContain('/system/settings/account')
    }
  })

  it('gives the lecturer the coursework and nothing it cannot act on', () => {
    const lecturer = urlsFor('LECTURER')

    expect(lecturer).toEqual(
      expect.arrayContaining([
        '/academics/courses',
        '/academics/classes',
        '/people/students',
        '/people/enrollments',
        '/people/attendance',
        '/people/results',
      ])
    )
    // No money, no lecturer-free catalogue pages, no administration.
    expect(lecturer).not.toContain('/finance/fees')
    expect(lecturer).not.toContain('/finance/invoices')
    expect(lecturer).not.toContain('/academics/schools')
    expect(lecturer).not.toContain('/people/staff')
  })

  it('gives the class representative the register and the student-like set', () => {
    const classRep = urlsFor('CLASS_REP')

    expect(classRep).toContain('/people/attendance')
    expect(classRep).toContain('/people/results')
    expect(classRep).toContain('/finance/invoices')
    // Enrollments are the office's and the lecturer's; a representative fills a register.
    expect(classRep).not.toContain('/people/enrollments')
  })

  it('gives the student the records that are its own', () => {
    const student = urlsFor('STUDENT')

    expect(student).toEqual(
      expect.arrayContaining([
        '/people/results',
        '/finance/invoices',
        '/finance/payments',
      ])
    )
    // A student reads its own register; it does not keep one.
    expect(student).not.toContain('/people/attendance')
    expect(student).not.toContain('/academics/schools')
  })

  it('never shows a role an empty sidebar', () => {
    for (const role of ROLE_NAMES) {
      expect(urlsFor(role).length).toBeGreaterThan(0)
    }
  })

  it('leaves no registered screen unreachable for every role at once', () => {
    const reachable = new Set(ROLE_NAMES.flatMap((role) => urlsFor(role)))
    for (const url of registeredUrls()) expect(reachable.has(url)).toBe(true)
  })

  it('never leaves an empty section behind', () => {
    for (const group of moduleGroups) {
      for (const section of visibleNavGroups(group.id, 'STUDENT')) {
        expect(section.items.length).toBeGreaterThan(0)
        for (const item of section.items) {
          if (item.items) expect(item.items.length).toBeGreaterThan(0)
        }
      }
    }
  })
})

describe('visibleNavSections', () => {
  it('flattens the four groups into the one shell, in launcher order', () => {
    const sections = visibleNavSections('SUPER_ADMIN')

    expect(sections.map((section) => section.title)).toEqual([
      'Dashboard',
      'Academic setup',
      'People',
      'Coursework',
      'Billing',
      'Administration',
      'Workspace',
    ])
  })

  it('keeps one section per title, so the sidebar can key on it', () => {
    const titles = moduleGroups.flatMap((group) =>
      navByGroup[group.id].map((section) => section.title)
    )

    expect(new Set(titles).size).toBe(titles.length)
    expect(
      visibleNavSections('LECTURER').map((section) => section.title)
    ).toEqual([
      'Dashboard',
      'Academic setup',
      'People',
      'Coursework',
      'Administration',
      'Workspace',
    ])
  })

  it('shows the Dashboard link for every signed-in role from the shared registry', () => {
    for (const role of ROLE_NAMES) {
      expect(visibleNavSections(role)[0]).toMatchObject({
        title: 'Dashboard',
        items: [{ title: 'Dashboard', url: '/' }],
      })
    }
  })

  it('returns role-filtered module shortcuts, including nested settings links', () => {
    expect(moduleShortcuts('academics', 'STUDENT')).toEqual([])
    expect(
      moduleShortcuts('people', 'CLASS_REP').map((item) => item.url)
    ).toContain('/people/attendance')
    expect(
      moduleShortcuts('system', 'STUDENT').map((item) => item.url)
    ).toEqual([
      '/system/help-center',
      '/system/settings',
      '/system/settings/account',
      '/system/settings/appearance',
      '/system/settings/notifications',
      '/system/settings/display',
    ])
  })
})
