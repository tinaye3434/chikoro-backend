import { createFileRoute } from '@tanstack/react-router'
import { EnrollmentBulkPage } from '@/features/enrollment-bulk'
import { parseBulkEnrollmentSearch } from '@/features/enrollment-bulk/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/enrollments/new')({
  validateSearch: parseBulkEnrollmentSearch,
  component: BulkEnrollmentRoute,
})

function BulkEnrollmentRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <EnrollmentBulkPage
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
