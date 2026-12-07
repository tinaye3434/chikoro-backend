import { createFileRoute } from '@tanstack/react-router'
import { StudentsPage } from '@/features/students'
import { parseStudentSearch } from '@/features/students/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/students/')({
  validateSearch: parseStudentSearch,
  component: StudentsRoute,
})

function StudentsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <StudentsPage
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
