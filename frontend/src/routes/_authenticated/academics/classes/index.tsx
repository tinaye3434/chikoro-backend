import { createFileRoute } from '@tanstack/react-router'
import { ClassesPage } from '@/features/classes'
import { parseClassSearch } from '@/features/classes/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/classes/')({
  validateSearch: parseClassSearch,
  component: ClassesRoute,
})

function ClassesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ClassesPage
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
