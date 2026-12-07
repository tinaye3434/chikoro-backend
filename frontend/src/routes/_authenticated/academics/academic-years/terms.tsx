import { createFileRoute } from '@tanstack/react-router'
import { TermsPage } from '@/features/terms'
import { parseTermSearch } from '@/features/terms/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/academics/academic-years/terms'
)({
  validateSearch: parseTermSearch,
  component: TermsRoute,
})

function TermsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <TermsPage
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
