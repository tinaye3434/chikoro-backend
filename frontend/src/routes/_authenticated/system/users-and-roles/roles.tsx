import { createFileRoute } from '@tanstack/react-router'
import { RolesPage } from '@/features/roles'
import { parseRoleSearch } from '@/features/roles/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/system/users-and-roles/roles'
)({
  validateSearch: parseRoleSearch,
  component: RolesRoute,
})

function RolesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <RolesPage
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
