import type { ModuleTab } from '@/components/crud'

/** The `/system/users-and-roles` sidebar entry is backed by two resources. */
export const USERS_AND_ROLES_TABS: ModuleTab[] = [
  { label: 'Users', to: '/system/users-and-roles' },
  { label: 'Roles', to: '/system/users-and-roles/roles' },
]
