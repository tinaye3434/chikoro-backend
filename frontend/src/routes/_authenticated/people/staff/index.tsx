import { createFileRoute } from '@tanstack/react-router'
import { StaffPage } from '@/features/staff'
import { parseStaffSearch } from '@/features/staff/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/staff/')({
  validateSearch: parseStaffSearch,
  component: StaffRoute,
})

function StaffRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <StaffPage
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
