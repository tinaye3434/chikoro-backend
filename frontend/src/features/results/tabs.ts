import type { ModuleTab } from '@/components/crud'

/** The `/people/results` sidebar entry is backed by two resources. */
export const RESULT_TABS: ModuleTab[] = [
  { label: 'Coursework', to: '/people/results' },
  { label: 'Annual exams', to: '/people/results/annual-exams' },
]
