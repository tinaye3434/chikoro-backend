import { createFileRoute } from '@tanstack/react-router'
import { ClassYearsPage } from '@/features/class-academic-years'
import { parseClassYearSearch } from '@/features/class-academic-years/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/academics/classes/class-years'
)({
  validateSearch: parseClassYearSearch,
  component: ClassYearsRoute,
})

function ClassYearsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ClassYearsPage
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
