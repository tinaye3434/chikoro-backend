import { createFileRoute } from '@tanstack/react-router'
import { AcademicYearsPage } from '@/features/academic-years'
import { parseAcademicYearSearch } from '@/features/academic-years/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/academics/academic-years/'
)({
  validateSearch: parseAcademicYearSearch,
  component: AcademicYearsRoute,
})

function AcademicYearsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AcademicYearsPage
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
