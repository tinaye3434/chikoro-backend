import { createFileRoute } from '@tanstack/react-router'
import { ProgrammesPage } from '@/features/programmes'
import { parseProgrammeSearch } from '@/features/programmes/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/programmes/')({
  validateSearch: parseProgrammeSearch,
  component: ProgrammesRoute,
})

function ProgrammesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ProgrammesPage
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
