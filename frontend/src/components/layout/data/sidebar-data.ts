import type { LinkProps } from '@tanstack/react-router'
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LifeBuoy,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import { type NavGroup } from '../types'

/** The four top-level groups. Each one owns exactly one URL prefix. */
export type ModuleGroupId = 'academics' | 'people' | 'finance' | 'system'

export type ModuleGroup = {
  id: ModuleGroupId
  title: string
  /** One line, shown on the launcher card and the group dashboard heading. */
  description: string
  icon: React.ElementType
  /** The group dashboard route; every module URL in the group starts with it. */
  to: NonNullable<LinkProps['to']>
}

const academicsGroup: ModuleGroup = {
  id: 'academics',
  title: 'Academics',
  description:
    'Schools, programmes, classes, courses and the academic calendar.',
  icon: GraduationCap,
  to: '/academics',
}

const peopleGroup: ModuleGroup = {
  id: 'people',
  title: 'People',
  description: 'Students and lecturers, enrollments, attendance and results.',
  icon: Users,
  to: '/people',
}

const financeGroup: ModuleGroup = {
  id: 'finance',
  title: 'Finance',
  description: 'Fee types, fee structures, invoices and payments.',
  icon: Wallet,
  to: '/finance',
}

const systemGroup: ModuleGroup = {
  id: 'system',
  title: 'System',
  description: 'Users and roles, workspace settings and help.',
  icon: Settings,
  to: '/system',
}

/** Launcher order; the group switcher and the `$group` shells reuse it. */
export const moduleGroups: ModuleGroup[] = [
  academicsGroup,
  peopleGroup,
  financeGroup,
  systemGroup,
]

export const moduleGroupById: Record<ModuleGroupId, ModuleGroup> = {
  academics: academicsGroup,
  people: peopleGroup,
  finance: financeGroup,
  system: systemGroup,
}

/**
 * The single navigation truth. `AppSidebar`, `CommandMenu` and the group
 * dashboards all read from here, so a module is registered in one place and
 * every one of its URLs is prefixed with the group id.
 */
export const navByGroup: Record<ModuleGroupId, NavGroup[]> = {
  academics: [
    {
      title: 'Academic setup',
      items: [
        {
          title: 'Schools',
          url: '/academics/schools',
          icon: GraduationCap,
        },
        {
          title: 'Programmes',
          url: '/academics/programmes',
          icon: BookOpen,
        },
        {
          title: 'Courses',
          url: '/academics/courses',
          icon: BookOpen,
        },
        {
          title: 'Academic years & terms',
          url: '/academics/academic-years',
          icon: CalendarDays,
        },
        {
          title: 'Classes',
          url: '/academics/classes',
          icon: Users,
        },
      ],
    },
  ],
  people: [
    {
      title: 'People',
      items: [
        {
          title: 'Students',
          url: '/people/students',
          icon: GraduationCap,
        },
        {
          title: 'Lecturers',
          url: '/people/lecturers',
          icon: Users,
        },
      ],
    },
    {
      title: 'Coursework',
      items: [
        {
          title: 'Enrollments',
          url: '/people/enrollments',
          icon: ClipboardCheck,
        },
        {
          title: 'Attendance',
          url: '/people/attendance',
          icon: ClipboardCheck,
        },
        {
          title: 'Results',
          url: '/people/results',
          icon: BookOpen,
        },
      ],
    },
  ],
  finance: [
    {
      title: 'Billing',
      items: [
        {
          title: 'Fee types & structures',
          url: '/finance/fees',
          icon: Wallet,
        },
        {
          title: 'Invoices',
          url: '/finance/invoices',
          icon: Wallet,
        },
        {
          title: 'Payments',
          url: '/finance/payments',
          icon: Wallet,
        },
      ],
    },
  ],
  system: [
    {
      title: 'Administration',
      items: [
        {
          title: 'Users & roles',
          url: '/system/users-and-roles',
          icon: Users,
        },
        {
          title: 'Help center',
          url: '/system/help-center',
          icon: LifeBuoy,
        },
      ],
    },
    {
      title: 'Workspace',
      items: [
        {
          title: 'Settings',
          icon: Settings,
          items: [
            { title: 'Profile', url: '/system/settings' },
            { title: 'Account', url: '/system/settings/account' },
            { title: 'Appearance', url: '/system/settings/appearance' },
            { title: 'Notifications', url: '/system/settings/notifications' },
            { title: 'Display', url: '/system/settings/display' },
          ],
        },
      ],
    },
  ],
}

/**
 * Display name for a `$module` URL segment, read from the registry so the
 * placeholder page never keeps a second, drifting copy of the module list.
 */
export function moduleTitle(
  groupId: ModuleGroupId,
  slug: string
): string | undefined {
  const target = `/${groupId}/${slug}`
  for (const navGroup of navByGroup[groupId]) {
    for (const item of navGroup.items) {
      if (item.items) {
        const subItem = item.items.find((candidate) => candidate.url === target)
        if (subItem) return subItem.title
        continue
      }
      if (item.url === target) return item.title
    }
  }
  return undefined
}
