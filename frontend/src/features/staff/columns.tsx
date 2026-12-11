import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import { STAFF_TYPE_LABELS, type Staff } from '@/api/staff'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type StaffColumnActions = {
  onView: (staff: Staff) => void
  onEdit: (staff: Staff) => void
  onDelete: (staff: Staff) => void
}

/**
 * Column definitions for the staff table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`. Only
 * `firstName`, `lastName`, `email` and `type` are sortable (see
 * `STAFF_SORT_FIELDS`); `school` and `type` are also the faceted filter columns.
 */
export function staffColumns({
  onView,
  onEdit,
  onDelete,
}: StaffColumnActions): ColumnDef<Staff>[] {
  return [
    {
      id: 'lastName',
      accessorFn: (staff) => staff.fields.lastName,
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
      accessorFn: (staff) => staff.fields.firstName,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='First name' />
      ),
    },
    {
      id: 'type',
      accessorFn: (staff) => staff.fields.type,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Type' />
      ),
      cell: ({ row }) => STAFF_TYPE_LABELS[row.original.fields.type],
    },
    {
      id: 'email',
      accessorFn: (staff) => staff.fields.email,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
    },
    {
      id: 'phoneNumber',
      accessorFn: (staff) => staff.fields.phoneNumber,
      enableSorting: false,
      header: () => <span>Phone</span>,
      cell: ({ row }) => row.original.fields.phoneNumber || '—',
    },
    {
      id: 'school',
      accessorFn: (staff) => staff.fields.school.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>School</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (staff) => staff.audit.updatedAt,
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
        const staff = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View staff member'
              onClick={() => onView(staff)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit staff member'
                onClick={() => onEdit(staff)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete staff member'
                onClick={() => onDelete(staff)}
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
