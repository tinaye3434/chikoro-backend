import { createFileRoute } from '@tanstack/react-router'
import { AnnualExamResultsPage } from '@/features/annual-exam-results'
import { parseAnnualExamResultSearch } from '@/features/annual-exam-results/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/people/results/annual-exams'
)({
  validateSearch: parseAnnualExamResultSearch,
  component: AnnualExamResultsRoute,
})

function AnnualExamResultsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AnnualExamResultsPage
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
