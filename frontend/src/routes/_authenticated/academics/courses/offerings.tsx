import { createFileRoute } from '@tanstack/react-router'
import { ClassCoursesPage } from '@/features/class-courses'
import { parseClassCourseSearch } from '@/features/class-courses/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/academics/courses/offerings'
)({
  validateSearch: parseClassCourseSearch,
  component: ClassCoursesRoute,
})

function ClassCoursesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ClassCoursesPage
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
