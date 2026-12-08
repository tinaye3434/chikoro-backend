import type { ModuleTab } from '@/components/crud'

/** The `/people/attendance` sidebar entry is backed by two resources. */
export const ATTENDANCE_TABS: ModuleTab[] = [
  { label: 'Sessions', to: '/people/attendance' },
  { label: 'Records', to: '/people/attendance/records' },
]
