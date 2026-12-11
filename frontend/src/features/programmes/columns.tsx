import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Programme } from '@/api/programmes'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type ProgrammeColumnActions = {
  onView: (programme: Programme) => void
  onEdit: (programme: Programme) => void
  onDelete: (programme: Programme) => void
}

/**
 * Column definitions for the programmes table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`.
 * Only `code`, `name` and `durationYears` are sortable (see
 * `PROGRAMME_SORT_FIELDS`).
 */
export function programmeColumns({
  onView,
  onEdit,
  onDelete,
}: ProgrammeColumnActions): ColumnDef<Programme>[] {
  return [
    {
      id: 'code',
      accessorFn: (programme) => programme.fields.code,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Code' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.code}</span>
      ),
    },
    {
      id: 'name',
      accessorFn: (programme) => programme.fields.name,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
    },
    {
      id: 'durationYears',
      accessorFn: (programme) => programme.fields.durationYears,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Duration' />
      ),
      cell: ({ row }) => {
        const years = row.original.fields.durationYears
        return `${years} year${years === 1 ? '' : 's'}`
      },
    },
    {
      id: 'updatedAt',
      accessorFn: (programme) => programme.audit.updatedAt,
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
        const programme = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View programme'
              onClick={() => onView(programme)}
            >
              <Eye />
            </Button>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit programme'
                onClick={() => onEdit(programme)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete programme'
                onClick={() => onDelete(programme)}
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
