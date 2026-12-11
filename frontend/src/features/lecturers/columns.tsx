import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Lecturer } from '@/api/lecturers'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type LecturerColumnActions = {
  onView: (lecturer: Lecturer) => void
  onEdit: (lecturer: Lecturer) => void
  onDelete: (lecturer: Lecturer) => void
}

/**
 * Column definitions for the lecturers table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`. Only
 * `firstName`, `lastName` and `email` are sortable (see `LECTURER_SORT_FIELDS`);
 * `school` is the faceted filter column.
 */
export function lecturerColumns({
  onView,
  onEdit,
  onDelete,
}: LecturerColumnActions): ColumnDef<Lecturer>[] {
  return [
    {
      id: 'lastName',
      accessorFn: (lecturer) => lecturer.fields.lastName,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Last name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.lastName}</span>
      ),
    },
    {
      id: 'firstName',
      accessorFn: (lecturer) => lecturer.fields.firstName,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='First name' />
      ),
    },
    {
      id: 'email',
      accessorFn: (lecturer) => lecturer.fields.email,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
    },
    {
      id: 'phoneNumber',
      accessorFn: (lecturer) => lecturer.fields.phoneNumber,
      enableSorting: false,
      header: () => <span>Phone</span>,
      cell: ({ row }) => row.original.fields.phoneNumber || '—',
    },
    {
      id: 'school',
      accessorFn: (lecturer) => lecturer.fields.school.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>School</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (lecturer) => lecturer.audit.updatedAt,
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
        const lecturer = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View lecturer'
              onClick={() => onView(lecturer)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit lecturer'
                onClick={() => onEdit(lecturer)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete lecturer'
                onClick={() => onDelete(lecturer)}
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
