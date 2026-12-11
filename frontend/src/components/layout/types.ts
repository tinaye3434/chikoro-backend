import { type LinkProps } from '@tanstack/react-router'
import { type RoleName } from '@/api/auth'

type BaseNavItem = {
  title: string
  badge?: string
  icon?: React.ElementType
  /**
   * Roles that may see this entry. Omitted means every signed-in role; the
   * filter runs in `visibleNavGroups`, so an entry is never restated per shell
   * and a role never gets a second navigation of its own.
   */
  roles?: readonly RoleName[]
}

type NavLink = BaseNavItem & {
  url: LinkProps['to'] | (string & {})
  items?: never
}

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] | (string & {}) })[]
  url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  title: string
  items: NavItem[]
}

export type { NavGroup, NavItem, NavCollapsible, NavLink, BaseNavItem }
