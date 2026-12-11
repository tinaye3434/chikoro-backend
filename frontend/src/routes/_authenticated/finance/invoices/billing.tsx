import { createFileRoute } from '@tanstack/react-router'
import { InvoiceBillingPage } from '@/features/invoice-billing'
import { parseBillingSearch } from '@/features/invoice-billing/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/finance/invoices/billing'
)({
  validateSearch: parseBillingSearch,
  component: InvoiceBillingRoute,
})

function InvoiceBillingRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <InvoiceBillingPage
      search={search}
      onSearchChange={(next) =>
        navigate({
          search: (previous) => ({ ...previous, ...next }),
          replace: true,
        })
      }
    />
  )
}
