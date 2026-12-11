import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Term } from '@/api/terms'
import { formatIsoDate } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type TermColumnActions = {
  onView: (term: Term) => void
  onEdit: (term: Term) => void
  onDelete: (term: Term) => void
}

/**
 * Column definitions for the terms table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`.
 * `academicYear` is the faceted filter column, so it is not sortable — the
 * backend allow-list has no `academicYear.id` sort key (see `TERM_SORT_FIELDS`).
 */
export function termColumns({
  onView,
  onEdit,
  onDelete,
}: TermColumnActions): ColumnDef<Term>[] {
  return [
    {
      id: 'termNumber',
      accessorFn: (term) => term.fields.termNumber,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='#' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.termNumber}</span>
      ),
    },
    {
      id: 'name',
      accessorFn: (term) => term.fields.name,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
    },
    {
      id: 'startDate',
      accessorFn: (term) => term.fields.startDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Starts' />
      ),
      cell: ({ row }) => formatIsoDate(row.original.fields.startDate),
    },
    {
      id: 'endDate',
      accessorFn: (term) => term.fields.endDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Ends' />
      ),
      cell: ({ row }) => formatIsoDate(row.original.fields.endDate),
    },
    {
      id: 'academicYear',
      accessorFn: (term) => term.fields.academicYear.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>Academic year</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (term) => term.audit.updatedAt,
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
        const term = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View term'
              onClick={() => onView(term)}
            >
              <Eye />
            </Button>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit term'
                onClick={() => onEdit(term)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete term'
                onClick={() => onDelete(term)}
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
