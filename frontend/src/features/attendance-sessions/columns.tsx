import type { ColumnDef } from '@tanstack/react-table'
import { ClipboardList, Eye, Pencil, Trash2 } from 'lucide-react'
import type { AttendanceSession } from '@/api/attendance-sessions'
import { formatIsoDate } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type AttendanceSessionColumnActions = {
  onView: (session: AttendanceSession) => void
  onRoster: (session: AttendanceSession) => void
  onEdit: (session: AttendanceSession) => void
  onDelete: (session: AttendanceSession) => void
}

/**
 * Column definitions for the sessions table. Column ids **are** the backend sort
 * keys, so only `sessionDate` and the audit timestamps are sortable;
 * `classCourse` and `term` are joins. Both arrive as `Reference`s that carry
 * only the course/term name (see `EntityMapper`), so the facets — built from
 * `listClassCourseOptions()`/`listTermOptions()` — are where the full labels
 * live.
 */
export function attendanceSessionColumns({
  onView,
  onRoster,
  onEdit,
  onDelete,
}: AttendanceSessionColumnActions): ColumnDef<AttendanceSession>[] {
  return [
    {
      id: 'sessionDate',
      accessorFn: (session) => session.fields.sessionDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Date' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>
          {formatIsoDate(row.original.fields.sessionDate)}
        </span>
      ),
    },
    {
      id: 'classCourse',
      accessorFn: (session) => session.fields.classCourse.label,
      header: () => <span>Course</span>,
    },
    {
      id: 'term',
      accessorFn: (session) => session.fields.term.label,
      header: () => <span>Term</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (session) => session.audit.updatedAt,
      enableSorting: false,
      header: () => <span>Updated</span>,
      cell: ({ row }) =>
        new Date(row.original.audit.updatedAt).toLocaleDateString(),
    },
    {
      id: 'actions',
      enableSorting: false,
      enableHiding: false,
      header: () => <div className='text-right'>Actions</div>,
      meta: { tdClassName: 'text-right' },
      cell: ({ row }) => {
        const session = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='Mark the roster'
              title='Mark the roster'
              onClick={() => onRoster(session)}
            >
              <ClipboardList />
            </Button>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View session'
              onClick={() => onView(session)}
            >
              <Eye />
            </Button>
            <Can permission='attendance-sessions:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit session'
                onClick={() => onEdit(session)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='attendance-sessions:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete session'
                onClick={() => onDelete(session)}
              >
                <Trash2 />
              </Button>
            </Can>
          </div>
        )
      },
    },
  ]
}
