import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { AttendanceRecord } from '@/api/attendance-records'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { presentLabel } from './schema'

type AttendanceRecordColumnActions = {
  onView: (record: AttendanceRecord) => void
  onEdit: (record: AttendanceRecord) => void
  onDelete: (record: AttendanceRecord) => void
}

/**
 * Column definitions for the records table. Column ids **are** the backend sort
 * keys: `status` (the stored boolean) is sortable, `student` and
 * `attendanceSessionId` are joins.
 *
 * A record carries only the student number and a bare session id (see
 * `EntityMapper`), so `sessionLabels` — built from
 * `listAttendanceSessionOptions()` — supplies the readable session.
 */
export function attendanceRecordColumns(
  { onView, onEdit, onDelete }: AttendanceRecordColumnActions,
  sessionLabels: Map<number, string>
): ColumnDef<AttendanceRecord>[] {
  return [
    {
      id: 'status',
      accessorFn: (record) => record.fields.present,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Attendance' />
      ),
      cell: ({ row }) => {
        const present = row.original.fields.present
        return (
          <Badge variant={present ? 'default' : 'outline'}>
            {presentLabel(present)}
          </Badge>
        )
      },
    },
    {
      id: 'student',
      accessorFn: (record) => record.fields.student.label,
      enableHiding: false,
      header: () => <span>Student number</span>,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.student.label}</span>
      ),
    },
    {
      id: 'attendanceSessionId',
      accessorFn: (record) => record.fields.attendanceSessionId,
      header: () => <span>Session</span>,
      cell: ({ row }) => {
        const id = row.original.fields.attendanceSessionId
        return sessionLabels.get(id) ?? `Session #${id}`
      },
    },
    {
      id: 'updatedAt',
      accessorFn: (record) => record.audit.updatedAt,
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
        const record = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View record'
              onClick={() => onView(record)}
            >
              <Eye />
            </Button>
            <Can permission='attendance-records:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit record'
                onClick={() => onEdit(record)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='attendance-records:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete record'
                onClick={() => onDelete(record)}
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
