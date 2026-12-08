import type { ModuleTab } from '@/components/crud'

/** The `/finance/fees` sidebar entry is backed by two resources. */
export const FEE_TABS: ModuleTab[] = [
  { label: 'Fee types', to: '/finance/fees' },
  { label: 'Fee structures', to: '/finance/fees/structures' },
]
