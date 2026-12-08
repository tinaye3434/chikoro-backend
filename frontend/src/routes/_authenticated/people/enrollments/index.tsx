import { createFileRoute } from '@tanstack/react-router'
import { EnrollmentsPage } from '@/features/enrollments'
import { parseEnrollmentSearch } from '@/features/enrollments/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/enrollments/')({
  validateSearch: parseEnrollmentSearch,
  component: EnrollmentsRoute,
})

function EnrollmentsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EnrollmentsPage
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
