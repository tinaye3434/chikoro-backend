import { createFileRoute } from '@tanstack/react-router'
import { AttendanceSessionsPage } from '@/features/attendance-sessions'
import { parseAttendanceSessionSearch } from '@/features/attendance-sessions/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/attendance/')({
  validateSearch: parseAttendanceSessionSearch,
  component: AttendanceSessionsRoute,
})

function AttendanceSessionsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AttendanceSessionsPage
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
