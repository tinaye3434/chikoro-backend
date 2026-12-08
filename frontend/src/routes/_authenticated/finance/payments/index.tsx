import { createFileRoute } from '@tanstack/react-router'
import { PaymentsPage } from '@/features/payments'
import { parsePaymentSearch } from '@/features/payments/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance/payments/')({
  validateSearch: parsePaymentSearch,
  component: PaymentsRoute,
})

function PaymentsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <PaymentsPage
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
