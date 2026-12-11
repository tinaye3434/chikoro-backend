import type { ModuleTab } from '@/components/crud'

/** The `/finance/invoices` entry is backed by the list and the billing run (D19). */
export const INVOICE_TABS: ModuleTab[] = [
  { label: 'Invoices', to: '/finance/invoices' },
  { label: 'Billing run', to: '/finance/invoices/billing' },
]
