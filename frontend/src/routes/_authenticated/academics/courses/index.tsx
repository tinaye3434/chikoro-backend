import { createFileRoute } from '@tanstack/react-router'
import { CoursesPage } from '@/features/courses'
import { parseCourseSearch } from '@/features/courses/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/courses/')({
  validateSearch: parseCourseSearch,
  component: CoursesRoute,
})

function CoursesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <CoursesPage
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
