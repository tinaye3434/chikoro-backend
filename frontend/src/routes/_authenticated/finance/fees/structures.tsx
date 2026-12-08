import { createFileRoute } from '@tanstack/react-router'
import { FeeStructuresPage } from '@/features/fee-structures'
import { parseFeeStructureSearch } from '@/features/fee-structures/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance/fees/structures')(
  {
    validateSearch: parseFeeStructureSearch,
    component: FeeStructuresRoute,
  }
)

function FeeStructuresRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FeeStructuresPage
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
