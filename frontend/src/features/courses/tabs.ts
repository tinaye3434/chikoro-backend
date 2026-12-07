import type { ModuleTab } from '@/components/crud'

/** The `/courses` sidebar entry is backed by two resources. */
export const COURSE_TABS: ModuleTab[] = [
  { label: 'Courses', to: '/courses' },
  { label: 'Offerings', to: '/courses/offerings' },
]
