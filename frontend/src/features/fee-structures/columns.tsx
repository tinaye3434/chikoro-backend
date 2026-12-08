import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { FeeStructure } from '@/api/fee-structures'
import { formatAmount } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AdminOnly } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type FeeStructureColumnActions = {
  onView: (structure: FeeStructure) => void
  onEdit: (structure: FeeStructure) => void
  onDelete: (structure: FeeStructure) => void
}

/**
 * Column definitions for the fee structures table. Column ids **are** the
 * backend sort field names: `useServerSort` writes them straight into `?sort=`.
 * `amount` and `currency` are sortable, `school` and `feeType` are joins (see
 * `FEE_STRUCTURE_SORT_FIELDS`). The amount and the currency sit in their own
 * cells, so both stay sortable without repeating the code in every amount.
 */
export function feeStructureColumns({
  onView,
  onEdit,
  onDelete,
}: FeeStructureColumnActions): ColumnDef<FeeStructure>[] {
  return [
    {
      id: 'school',
      accessorFn: (structure) => structure.fields.school.label,
      enableHiding: false,
      enableSorting: false,
      header: () => <span>School</span>,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.school.label}</span>
      ),
    },
    {
      id: 'feeType',
      accessorFn: (structure) => structure.fields.feeType.label,
      enableSorting: false,
      header: () => <span>Fee type</span>,
      cell: ({ row }) => row.original.fields.feeType.label,
    },
    {
      id: 'amount',
      accessorFn: (structure) => structure.fields.amount,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Amount' />
      ),
      cell: ({ row }) => (
        <span className='font-medium tabular-nums'>
          {formatAmount(row.original.fields.amount)}
        </span>
      ),
    },
    {
      id: 'currency',
      accessorFn: (structure) => structure.fields.currency,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Currency' />
      ),
      cell: ({ row }) => (
        <Badge variant='outline'>{row.original.fields.currency}</Badge>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (structure) => structure.audit.updatedAt,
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
        const structure = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View fee structure'
              onClick={() => onView(structure)}
            >
              <Eye />
            </Button>
            <AdminOnly>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit fee structure'
                onClick={() => onEdit(structure)}
              >
                <Pencil />
              </Button>
            </AdminOnly>
            <AdminOnly>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete fee structure'
                onClick={() => onDelete(structure)}
              >
                <Trash2 />
              </Button>
            </AdminOnly>
          </div>
        )
      },
    },
  ]
}
