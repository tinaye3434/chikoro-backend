import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { PaymentStatus } from '@/api/payment-status'
import type { Payment } from '@/api/payments'
import { formatAmount } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { PAYMENT_STATUS_LABELS } from './schema'

type PaymentColumnActions = {
  onView: (payment: Payment) => void
  onEdit: (payment: Payment) => void
  onDelete: (payment: Payment) => void
  /**
   * `invoice id → label`, built from `listInvoiceOptions()`. A payment only stores
   * its invoice's id (`PaymentFields.invoiceId`), so without this map the column
   * can show nothing but the number.
   */
  invoiceLabels: Record<number, string>
}

const STATUS_VARIANTS: Record<
  PaymentStatus,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  PENDING: 'outline',
  COMPLETED: 'default',
  FAILED: 'destructive',
}

/**
 * Column definitions for the payments table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`.
 *
 * Rows are `ResourceResponse<PaymentFields>`, so every accessor reads
 * `payments.fields.*`. `receiptNumber`, `amount` and `status` are sortable;
 * `invoice` is a label the client joins in, and `school`/`currency` come from the
 * parent invoice (`PaymentController.sortableFields()` lists neither).
 */
export function paymentColumns({
  onView,
  onEdit,
  onDelete,
  invoiceLabels,
}: PaymentColumnActions): ColumnDef<Payment>[] {
  return [
    {
      id: 'receiptNumber',
      accessorFn: (payment) => payment.fields.receiptNumber,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Receipt' />
      ),
      cell: ({ row }) => (
        <span className='font-mono text-sm'>
          {row.original.fields.receiptNumber}
        </span>
      ),
    },
    {
      id: 'invoice',
      accessorFn: (payment) =>
        invoiceLabels[payment.fields.invoiceId] ??
        `Invoice #${payment.fields.invoiceId}`,
      enableSorting: false,
      header: () => <span>Invoice</span>,
      cell: ({ row }) => (
        <span className='font-medium'>
          {invoiceLabels[row.original.fields.invoiceId] ??
            `Invoice #${row.original.fields.invoiceId}`}
        </span>
      ),
    },
    {
      id: 'school',
      accessorFn: (payment) => payment.fields.school.label,
      enableSorting: false,
      header: () => <span>School</span>,
      cell: ({ row }) => row.original.fields.school.label,
    },
    {
      id: 'amount',
      accessorFn: (payment) => payment.fields.amount,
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
      accessorFn: (payment) => payment.fields.currency,
      enableSorting: false,
      header: () => <span>Currency</span>,
      cell: ({ row }) => (
        <Badge variant='outline'>{row.original.fields.currency}</Badge>
      ),
    },
    {
      id: 'status',
      accessorFn: (payment) => payment.fields.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANTS[row.original.fields.status]}>
          {PAYMENT_STATUS_LABELS[row.original.fields.status]}
        </Badge>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (payment) => payment.audit.updatedAt,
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
        const payment = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View payment'
              onClick={() => onView(payment)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit payment'
                onClick={() => onEdit(payment)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete payment'
                onClick={() => onDelete(payment)}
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
