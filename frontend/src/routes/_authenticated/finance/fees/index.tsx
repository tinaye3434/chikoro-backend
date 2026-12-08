import { createFileRoute } from '@tanstack/react-router'
import { FeeTypesPage } from '@/features/fee-types'
import { parseFeeTypeSearch } from '@/features/fee-types/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance/fees/')({
  validateSearch: parseFeeTypeSearch,
  component: FeeTypesRoute,
})

function FeeTypesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FeeTypesPage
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
