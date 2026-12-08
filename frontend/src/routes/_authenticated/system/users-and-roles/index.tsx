import { createFileRoute } from '@tanstack/react-router'
import { UsersPage } from '@/features/users'
import { parseUserSearch } from '@/features/users/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/system/users-and-roles/')(
  {
    validateSearch: parseUserSearch,
    component: UsersRoute,
  }
)

function UsersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <UsersPage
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
