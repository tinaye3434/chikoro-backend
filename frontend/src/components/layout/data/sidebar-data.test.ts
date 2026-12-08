import { describe, expect, it } from 'vitest'
import {
  moduleGroupById,
  moduleGroups,
  moduleTitle,
  navByGroup,
  visibleNavGroups,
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
  function urlsFor(
    role: 'ADMIN' | 'LECTURER' | 'STUDENT' | 'GUARDIAN' | undefined
  ) {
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

  it('shows an administrator every registered URL', () => {
    expect(urlsFor('ADMIN').sort()).toEqual([...registeredUrls()].sort())
  })

  it('shows everything while the probe has not answered yet', () => {
    // A `undefined` role is "unknown", not "nobody": the guard owns that case, and
    // flickering the admin's own entries would be worse than a moment of extra nav.
    expect(urlsFor(undefined).sort()).toEqual([...registeredUrls()].sort())
  })

  it('hides the ADMIN-only entries from every other role', () => {
    for (const role of ['LECTURER', 'STUDENT', 'GUARDIAN'] as const) {
      expect(urlsFor(role)).not.toContain('/system/users-and-roles')
      // The rest of the group survives, so the sidebar is not emptied.
      expect(urlsFor(role)).toContain('/system/help-center')
      expect(urlsFor(role)).toContain('/system/settings/account')
      expect(urlsFor(role)).toContain('/finance/invoices')
    }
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
