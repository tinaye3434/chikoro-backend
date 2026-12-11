import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Receipt, Trash2 } from 'lucide-react'
import type { InvoiceStatus } from '@/api/invoice-status'
import type { Invoice } from '@/api/invoices'
import { formatAmount } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { invoicePaymentsSearch } from '@/features/payments/search'
import { INVOICE_STATUS_LABELS } from './schema'

type InvoiceColumnActions = {
  onView: (invoice: Invoice) => void
  onEdit: (invoice: Invoice) => void
  onDelete: (invoice: Invoice) => void
}

const STATUS_VARIANTS: Record<
  InvoiceStatus,
  'default' | 'secondary' | 'outline'
> = {
  UNPAID: 'outline',
  PARTIALLY_PAID: 'secondary',
  PAID: 'default',
}

/**
 * Column definitions for the invoices table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`.
 *
 * This is the only module whose rows are not wrapped in `ResourceResponse`
 * (`InvoiceResponse`, see `api/invoices.ts`), so every accessor reads a top-level
 * key instead of `fields.*`. `invoiceNumber`, the three money columns and
 * `status` are sortable; `school`, `student` and `term` are joins.
 *
 * `totalAmount`, `amountPaid` and `balance` get their own cells beside a single
 * `currency` column, so all three stay sortable without repeating the code.
 */
export function invoiceColumns({
  onView,
  onEdit,
  onDelete,
}: InvoiceColumnActions): ColumnDef<Invoice>[] {
  return [
    {
      id: 'invoiceNumber',
      accessorFn: (invoice) => invoice.invoiceNumber,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Invoice' />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-sm'>{row.original.invoiceNumber}</span>
      ),
    },
    {
      id: 'student',
      accessorFn: (invoice) => invoice.student.label,
      enableSorting: false,
      header: () => <span>Student</span>,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.student.label}</span>
      ),
    },
    {
      id: 'school',
      accessorFn: (invoice) => invoice.school.label,
      enableSorting: false,
      header: () => <span>School</span>,
      cell: ({ row }) => row.original.school.label,
    },
    {
      id: 'term',
      accessorFn: (invoice) => invoice.term.label,
      enableSorting: false,
      header: () => <span>Term</span>,
      cell: ({ row }) => row.original.term.label,
    },
    {
      id: 'totalAmount',
      accessorFn: (invoice) => invoice.totalAmount,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Total' />
      ),
      cell: ({ row }) => (
        <span className='font-medium tabular-nums'>
          {formatAmount(row.original.totalAmount)}
        </span>
      ),
    },
    {
      id: 'amountPaid',
      accessorFn: (invoice) => invoice.amountPaid,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Paid' />
      ),
      cell: ({ row }) => (
        <span className='tabular-nums'>
          {formatAmount(row.original.amountPaid)}
        </span>
      ),
    },
    {
      id: 'balance',
      accessorFn: (invoice) => invoice.balance,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Balance' />
      ),
      cell: ({ row }) => (
        <span className='tabular-nums'>
          {formatAmount(row.original.balance)}
        </span>
      ),
    },
    {
      id: 'currency',
      accessorFn: (invoice) => invoice.currency,
      enableSorting: false,
      header: () => <span>Currency</span>,
      cell: ({ row }) => (
        <Badge variant='outline'>{row.original.currency}</Badge>
      ),
    },
    {
      id: 'status',
      accessorFn: (invoice) => invoice.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANTS[row.original.status]}>
          {INVOICE_STATUS_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (invoice) => invoice.audit.updatedAt,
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
        const invoice = row.original
        return (
          <div className='flex justify-end gap-1'>
            {/*
              The drill-down into the payments module: the payments page filters on
              `?invoiceId=`, so this is a plain link rather than a callback — it stays
              a real anchor and the URL remains the only filter state.
            */}
            <Button size='icon' variant='ghost' asChild>
              <Link
                to='/finance/payments'
                search={invoicePaymentsSearch(invoice.id)}
                aria-label='View payments for this invoice'
              >
                <Receipt />
              </Link>
            </Button>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View invoice'
              onClick={() => onView(invoice)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit invoice'
                onClick={() => onEdit(invoice)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete invoice'
                onClick={() => onDelete(invoice)}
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
