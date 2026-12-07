import { createFileRoute } from '@tanstack/react-router'
import { LecturersPage } from '@/features/lecturers'
import { parseLecturerSearch } from '@/features/lecturers/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/lecturers/')({
  validateSearch: parseLecturerSearch,
  component: LecturersRoute,
})

function LecturersRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <LecturersPage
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
