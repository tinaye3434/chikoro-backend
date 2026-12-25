import type { LinkProps } from '@tanstack/react-router'
import {
  Home,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  LifeBuoy,
  MapPin,
  Settings,
  Upload,
  Users,
  Wallet,
} from 'lucide-react'
import { OFFICE_ROLES, type RoleName } from '@/api/auth'
import { type BaseNavItem, type NavGroup, type NavItem } from '../types'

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
  description: 'Students and staff, enrollments, attendance and results.',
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

const dashboardSection: NavGroup = {
  title: 'Dashboard',
  items: [{ title: 'Dashboard', url: '/', icon: Home }],
}

/**
 * Who sees a nav entry. Reads are open to every session (`specs/10-api-contract.md` §7), so these
 * arrays gate *navigation*, never access: the sidebar shows the three offices above a school every
 * screen, the school office only the screens of its own school (Classes under Academic setup,
 * Invoices and Payments under Billing, plus its people, users, import and workspace screens — never
 * the national catalogue or the price list), the lecturer the coursework it teaches, the class
 * representative the register it fills, and the student only the records that are its own. The
 * server still refuses every write the role lacks (`RoleEnum.permissions()`), so an over-broad
 * entry costs a `403`, not a hole.
 */
const ADMINISTRATORS = OFFICE_ROLES

/**
 * The offices above a school: super, national and zonal. They own the national catalogue — zones,
 * schools, programmes, academic years & terms and the price list — which the school office's sidebar
 * does not list.
 */
const SENIOR_OFFICES: readonly RoleName[] = OFFICE_ROLES.filter(
  (role) => role !== 'SCHOOL_ADMIN'
)

/** Courses: the offices above a school and the lecturer who teaches them. */
const SENIOR_OFFICES_AND_LECTURERS: readonly RoleName[] = [
  ...SENIOR_OFFICES,
  'LECTURER',
]

/** Classes and enrollments: the four offices, the school office included, and the lecturer. */
const ADMINISTRATORS_AND_LECTURERS: readonly RoleName[] = [
  ...OFFICE_ROLES,
  'LECTURER',
]

/** Who keeps a register: the office opens the session, the lecturer or the representative fills it. */
const REGISTER_KEEPERS: readonly RoleName[] = [
  ...OFFICE_ROLES,
  'LECTURER',
  'CLASS_REP',
]

/** Whose own record it is: the student-like roles, plus the office that bills them. */
const ADMINISTRATORS_AND_STUDENTS: readonly RoleName[] = [
  ...OFFICE_ROLES,
  'CLASS_REP',
  'STUDENT',
]

/**
 * The single navigation truth. `AppSidebar`, `CommandMenu`, the home dashboard
 * and the group dashboards all read from here, so a module is registered in one
 * place and every one of its URLs is prefixed with the group id.
 */
export const navByGroup: Record<ModuleGroupId, NavGroup[]> = {
  academics: [
    {
      title: 'Academic setup',
      items: [
        {
          title: 'Zones',
          url: '/academics/zones',
          icon: MapPin,
          roles: SENIOR_OFFICES,
        },
        {
          title: 'Schools',
          url: '/academics/schools',
          icon: GraduationCap,
          roles: SENIOR_OFFICES,
        },
        {
          title: 'Programmes',
          url: '/academics/programmes',
          icon: BookOpen,
          roles: SENIOR_OFFICES,
        },
        {
          title: 'Courses',
          url: '/academics/courses',
          icon: BookOpen,
          roles: SENIOR_OFFICES_AND_LECTURERS,
        },
        {
          title: 'Academic years & terms',
          url: '/academics/academic-years',
          icon: CalendarDays,
          roles: SENIOR_OFFICES,
        },
        {
          title: 'Classes',
          url: '/academics/classes',
          icon: Users,
          roles: ADMINISTRATORS_AND_LECTURERS,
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
          roles: REGISTER_KEEPERS,
        },
        {
          title: 'Staff',
          url: '/people/staff',
          icon: Users,
          roles: ADMINISTRATORS,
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
          roles: ADMINISTRATORS_AND_LECTURERS,
        },
        {
          title: 'Attendance',
          url: '/people/attendance',
          icon: CalendarDays,
          roles: REGISTER_KEEPERS,
        },
        {
          // Every role reads a mark: the office, the lecturer, the representative
          // and the student whose mark it is — so no `roles` array.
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
          roles: SENIOR_OFFICES,
        },
        {
          title: 'Invoices',
          url: '/finance/invoices',
          icon: Wallet,
          roles: ADMINISTRATORS_AND_STUDENTS,
        },
        {
          title: 'Payments',
          url: '/finance/payments',
          icon: Wallet,
          roles: ADMINISTRATORS_AND_STUDENTS,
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
          roles: ADMINISTRATORS,
        },
        {
          title: 'Bulk import',
          url: '/system/imports',
          icon: Upload,
          roles: ADMINISTRATORS,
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

/** An entry without `roles` is open to everyone; an unknown role sees it too, until the probe answers. */
function isVisible(item: BaseNavItem, role: RoleName | undefined): boolean {
  if (!item.roles || !role) return true
  return item.roles.includes(role)
}

/**
 * The nav registry as one role sees it: `roles` entries the role may not reach
 * are dropped, a collapsible that loses all of its children goes with them, and
 * a section that loses all of its items disappears. `AppSidebar` and
 * `CommandMenu` both filter through here, so a module is still declared once.
 */
export function visibleNavGroups(
  groupId: ModuleGroupId,
  role: RoleName | undefined
): NavGroup[] {
  return navByGroup[groupId]
    .map((navGroup) => ({
      ...navGroup,
      items: visibleItems(navGroup.items, role),
    }))
    .filter((navGroup) => navGroup.items.length > 0)
}

/**
 * The whole registry as one role sees it, in launcher order: every group's sections flattened for
 * the one vertical shell. `AppSidebar` and `CommandMenu` both read this, so the seven roles share a
 * single navigation and differ only by the entries their `roles` arrays keep.
 */
export function visibleNavSections(role: RoleName | undefined): NavGroup[] {
  return [
    dashboardSection,
    ...moduleGroups.flatMap((group) => visibleNavGroups(group.id, role)),
  ]
}

/** Flat role-filtered module links for dashboards and launchers. */
export function moduleShortcuts(
  groupId: ModuleGroupId,
  role: RoleName | undefined
) {
  return visibleNavGroups(groupId, role).flatMap((section) =>
    section.items.flatMap((item) => item.items ?? [item])
  )
}

function visibleItems(items: NavItem[], role: RoleName | undefined): NavItem[] {
  const visible: NavItem[] = []
  for (const item of items) {
    if (item.items) {
      const subItems = item.items.filter((subItem) => isVisible(subItem, role))
      if (subItems.length) visible.push({ ...item, items: subItems })
      continue
    }
    if (isVisible(item, role)) visible.push(item)
  }
  return visible
}
