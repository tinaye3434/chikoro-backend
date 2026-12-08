import { createFileRoute } from '@tanstack/react-router'
import { AttendanceRecordsPage } from '@/features/attendance-records'
import { parseAttendanceRecordSearch } from '@/features/attendance-records/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute(
  '/_authenticated/people/attendance/records'
)({
  validateSearch: parseAttendanceRecordSearch,
  component: AttendanceRecordsRoute,
})

function AttendanceRecordsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <AttendanceRecordsPage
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
