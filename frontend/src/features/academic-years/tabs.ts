import type { ModuleTab } from '@/components/crud'

/** The `/academic-years` sidebar entry is backed by two resources. */
export const ACADEMIC_YEAR_TABS: ModuleTab[] = [
  { label: 'Academic years', to: '/academic-years' },
  { label: 'Terms', to: '/academic-years/terms' },
]
