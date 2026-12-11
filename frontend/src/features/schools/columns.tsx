import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { School } from '@/api/schools'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { SCHOOL_STATUS_LABELS } from './schema'

type SchoolColumnActions = {
  onView: (school: School) => void
  onEdit: (school: School) => void
  onDelete: (school: School) => void
}

/**
 * Column definitions for the schools table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`.
 * Only `name` and `status` are sortable (see `SCHOOL_SORT_FIELDS`).
 */
export function schoolColumns({
  onView,
  onEdit,
  onDelete,
}: SchoolColumnActions): ColumnDef<School>[] {
  return [
    {
      id: 'name',
      accessorFn: (school) => school.fields.name,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.name}</span>
      ),
    },
    {
      id: 'zone',
      accessorFn: (school) => school.fields.zone?.label ?? '',
      enableSorting: false,
      header: () => <span>Zone</span>,
      cell: ({ row }) => row.original.fields.zone?.label || '—',
    },
    {
      id: 'status',
      accessorFn: (school) => school.fields.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const status = row.original.fields.status
        return (
          <Badge variant={status === 'ACTIVE' ? 'default' : 'secondary'}>
            {SCHOOL_STATUS_LABELS[status]}
          </Badge>
        )
      },
    },
    {
      id: 'email',
      accessorFn: (school) => school.fields.email,
      enableSorting: false,
      header: () => <span>Email</span>,
      cell: ({ row }) => row.original.fields.email || '—',
    },
    {
      id: 'phoneNumber',
      accessorFn: (school) => school.fields.phoneNumber,
      enableSorting: false,
      header: () => <span>Phone</span>,
      cell: ({ row }) => row.original.fields.phoneNumber || '—',
    },
    {
      id: 'address',
      accessorFn: (school) => school.fields.address,
      enableSorting: false,
      header: () => <span>Address</span>,
      cell: ({ row }) => (
        <span className='line-clamp-2 max-w-[24rem] text-muted-foreground'>
          {row.original.fields.address || '—'}
        </span>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (school) => school.audit.updatedAt,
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
        const school = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View school'
              onClick={() => onView(school)}
            >
              <Eye />
            </Button>
            <Can permission='schools:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit school'
                onClick={() => onEdit(school)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='schools:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete school'
                onClick={() => onDelete(school)}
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
