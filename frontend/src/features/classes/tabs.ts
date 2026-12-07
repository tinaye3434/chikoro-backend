import type { ModuleTab } from '@/components/crud'

/** The `/classes` sidebar entry is backed by two resources. */
export const CLASS_TABS: ModuleTab[] = [
  { label: 'Classes', to: '/academics/classes' },
  { label: 'Class years', to: '/academics/classes/class-years' },
]
