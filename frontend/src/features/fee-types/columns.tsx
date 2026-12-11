import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { FeeType } from '@/api/fee-types'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type FeeTypeColumnActions = {
  onView: (feeType: FeeType) => void
  onEdit: (feeType: FeeType) => void
  onDelete: (feeType: FeeType) => void
}

/**
 * Column definitions for the fee types table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`. Only
 * `code` and `name` are sortable (see `FEE_TYPE_SORT_FIELDS`).
 */
export function feeTypeColumns({
  onView,
  onEdit,
  onDelete,
}: FeeTypeColumnActions): ColumnDef<FeeType>[] {
  return [
    {
      id: 'code',
      accessorFn: (feeType) => feeType.fields.code,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Code' />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-sm font-medium'>
          {row.original.fields.code}
        </span>
      ),
    },
    {
      id: 'name',
      accessorFn: (feeType) => feeType.fields.name,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => row.original.fields.name,
    },
    {
      id: 'updatedAt',
      accessorFn: (feeType) => feeType.audit.updatedAt,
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
        const feeType = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View fee type'
              onClick={() => onView(feeType)}
            >
              <Eye />
            </Button>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit fee type'
                onClick={() => onEdit(feeType)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete fee type'
                onClick={() => onDelete(feeType)}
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
