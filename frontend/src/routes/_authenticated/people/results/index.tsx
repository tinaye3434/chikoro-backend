import { createFileRoute } from '@tanstack/react-router'
import { CourseworkResultsPage } from '@/features/coursework-results'
import { parseCourseworkResultSearch } from '@/features/coursework-results/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/results/')({
  validateSearch: parseCourseworkResultSearch,
  component: CourseworkResultsRoute,
})

function CourseworkResultsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <CourseworkResultsPage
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
