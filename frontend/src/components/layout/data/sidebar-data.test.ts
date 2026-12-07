import { describe, expect, it } from 'vitest'
import {
  moduleGroupById,
  moduleGroups,
  moduleTitle,
  navByGroup,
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
