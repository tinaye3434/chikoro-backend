import { createFileRoute } from '@tanstack/react-router'
import { SchoolsPage } from '@/features/schools'
import { parseSchoolSearch } from '@/features/schools/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/schools/')({
  validateSearch: parseSchoolSearch,
  component: SchoolsRoute,
})

function SchoolsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <SchoolsPage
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
