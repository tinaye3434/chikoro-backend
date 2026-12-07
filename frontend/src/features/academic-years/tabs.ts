import type { ModuleTab } from '@/components/crud'

/** The `/academic-years` sidebar entry is backed by two resources. */
export const ACADEMIC_YEAR_TABS: ModuleTab[] = [
  { label: 'Academic years', to: '/academics/academic-years' },
  { label: 'Terms', to: '/academics/academic-years/terms' },
]
