import { createFileRoute } from '@tanstack/react-router'
import { InvoicesPage } from '@/features/invoices'
import { parseInvoiceSearch } from '@/features/invoices/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance/invoices/')({
  validateSearch: parseInvoiceSearch,
  component: InvoicesRoute,
})

function InvoicesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <InvoicesPage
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
