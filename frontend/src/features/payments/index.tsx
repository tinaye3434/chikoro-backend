import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnFiltersState,
  type OnChangeFn,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import { listInvoiceOptions } from '@/api/invoices'
import { listSchoolOptions } from '@/api/lookups'
import { PAYMENT_STATUSES, type PaymentStatus } from '@/api/payment-status'
import {
  createPayment,
  deletePayment,
  listPayments,
  updatePayment,
  type Payment,
  type PaymentInput,
} from '@/api/payments'
import { queryKeys } from '@/api/query-keys'
import { parseOptionalEnum } from '@/lib/list-search'
import { CURRENCY_LABELS, formatMoney } from '@/lib/money'
import { useServerSort } from '@/hooks/use-server-sort'
import { type NavigateFn, useTableUrlState } from '@/hooks/use-table-url-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import {
  DeleteRecordDialog,
  ListEmpty,
  ListError,
  ListSkeleton,
  PageHeading,
  RecordDetailsDialog,
  useDeleteMutation,
  useSaveMutation,
  type DetailRow,
} from '@/components/crud'
import { DataTablePagination, DataTableToolbar } from '@/components/data-table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { paymentColumns } from './columns'
import { PaymentFormDialog } from './payment-form-dialog'
import { PAYMENT_STATUS_LABELS } from './schema'
import {
  PAYMENT_DEFAULT_PAGE_SIZE,
  PAYMENT_DEFAULT_SORT,
  PAYMENT_SORT_FIELDS,
  type PaymentSearch,
} from './search'

type Props = {
  search: PaymentSearch
  onSearchChange: (next: Partial<PaymentSearch>) => void
}

/**
 * The facets are keyed on the **column id**, so this constant is the single place
 * that ties a `?invoiceId=`-style param to the column the toolbar filters on. All
 * three are real columns because the toolbar needs one to hang a facet on.
 */
const FILTER_IDS = {
  school: 'school',
  invoice: 'invoice',
  status: 'status',
} as const

export function PaymentsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Payment | null>(null)
  const [viewing, setViewing] = useState<Payment | null>(null)
  const [deleting, setDeleting] = useState<Payment | null>(null)

  const paymentsQuery = useQuery({
    queryKey: queryKeys.payments(search),
    queryFn: () => listPayments(search),
  })
  const invoicesQuery = useQuery({
    queryKey: queryKeys.invoiceOptions,
    queryFn: listInvoiceOptions,
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })

  // A payment write rewrites its invoice (`amountPaid`, `balance`, `status`), so
  // both mutations invalidate the `invoices` prefix as well — the option list, the
  // facet and the invoices page all sit under it.
  const saveMutation = useSaveMutation<PaymentInput>({
    resourceKey: ['payments'],
    alsoInvalidate: [['invoices']],
    create: createPayment,
    update: updatePayment,
    createdMessage: 'Payment recorded',
    updatedMessage: 'Payment updated',
  })
  const deleteMutation = useDeleteMutation<Payment>({
    resourceKey: ['payments'],
    alsoInvalidate: [['invoices']],
    remove: deletePayment,
    successMessage: 'Payment deleted',
    onDeleted: () => setDeleting(null),
  })

  // `useTableUrlState` speaks `NavigateFn`; the page owns the actual navigation.
  const navigate: NavigateFn = useCallback(
    (options) => {
      if (options.search === true) return
      const next =
        typeof options.search === 'function'
          ? options.search(search)
          : options.search
      onSearchChange(next as Partial<PaymentSearch>)
    },
    [onSearchChange, search]
  )

  const { pagination, onPaginationChange, ensurePageInRange } =
    useTableUrlState({
      search,
      navigate,
      pagination: {
        pageKey: 'page',
        pageSizeKey: 'size',
        defaultPageSize: PAYMENT_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: PAYMENT_SORT_FIELDS,
    fallbackSort: PAYMENT_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.schoolId)
      filters.push({
        id: FILTER_IDS.school,
        value: [String(search.schoolId)],
      })
    if (search.invoiceId)
      filters.push({
        id: FILTER_IDS.invoice,
        value: [String(search.invoiceId)],
      })
    if (search.status)
      filters.push({ id: FILTER_IDS.status, value: [search.status] })
    return filters
  }, [search.schoolId, search.invoiceId, search.status])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const selected = (columnId: string) => {
      const value = next.find((filter) => filter.id === columnId)?.value
      return Array.isArray(value) && value.length ? String(value[0]) : ''
    }
    const idFor = (columnId: string) => {
      const raw = selected(columnId)
      const parsed = Number(raw)
      return raw !== '' && Number.isInteger(parsed) && parsed > 0
        ? parsed
        : undefined
    }
    onSearchChange({
      schoolId: idFor(FILTER_IDS.school),
      invoiceId: idFor(FILTER_IDS.invoice),
      status: parseOptionalEnum<PaymentStatus>(
        selected(FILTER_IDS.status),
        PAYMENT_STATUSES
      ),
      page: 0,
    })
  }

  const invoiceOptions = invoicesQuery.data ?? []
  const invoiceLabels = useMemo(() => {
    const labels: Record<number, string> = {}
    for (const invoice of invoiceOptions) {
      labels[invoice.id] = invoice.label
    }
    return labels
  }, [invoiceOptions])

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      paymentColumns({
        onView: setViewing,
        onEdit: (payment) => {
          setEditing(payment)
          setFormOpen(true)
        },
        onDelete: setDeleting,
        invoiceLabels,
      }),
    [invoiceLabels]
  )

  const page = paymentsQuery.data
  const payments = page?.content ?? []

  const table = useReactTable({
    data: payments,
    columns,
    state: { pagination, sorting, columnFilters },
    pageCount: page?.totalPages ?? 0,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    onPaginationChange,
    onSortingChange,
    onColumnFiltersChange,
    getCoreRowModel: getCoreRowModel(),
  })

  // Deleting the last row of the last page leaves `?page=` dangling.
  const totalPages = page?.totalPages
  useEffect(() => {
    if (totalPages !== undefined) {
      ensurePageInRange(totalPages, { resetTo: 'last' })
    }
  }, [ensurePageInRange, totalPages])

  const schoolFilterOptions = (schoolsQuery.data ?? []).map((school) => ({
    label: school.label,
    value: String(school.id),
  }))
  /**
   * A drill-down from `/finance/invoices` can name an invoice that the option list
   * (capped at one page) does not carry. `DataTableFacetedFilter` resolves the chip
   * by looking the selected value up in `options`, so without this the filter would
   * apply invisibly.
   */
  const invoiceFilterOptions = useMemo(() => {
    const options = invoiceOptions.map((invoice) => ({
      label: invoice.label,
      value: String(invoice.id),
    }))
    const selected = search.invoiceId
    if (
      selected &&
      !options.some((option) => option.value === String(selected))
    ) {
      options.unshift({
        label: `Invoice #${selected}`,
        value: String(selected),
      })
    }
    return options
  }, [invoiceOptions, search.invoiceId])
  const statusFilterOptions = PAYMENT_STATUSES.map((status) => ({
    label: PAYMENT_STATUS_LABELS[status],
    value: status,
  }))

  const viewingInvoice = viewing
    ? invoiceOptions.find((invoice) => invoice.id === viewing.fields.invoiceId)
    : undefined

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Receipt', value: viewing.fields.receiptNumber },
        {
          label: 'Invoice',
          value:
            invoiceLabels[viewing.fields.invoiceId] ??
            `Invoice #${viewing.fields.invoiceId}`,
        },
        ...(viewingInvoice
          ? [{ label: 'Student', value: viewingInvoice.studentLabel }]
          : []),
        { label: 'School', value: viewing.fields.school.label },
        {
          label: 'Status',
          value: PAYMENT_STATUS_LABELS[viewing.fields.status],
        },
        {
          label: 'Amount',
          value: formatMoney(viewing.fields.amount, viewing.fields.currency),
        },
        {
          label: 'Currency',
          value: CURRENCY_LABELS[viewing.fields.currency],
        },
        {
          label: 'Created',
          value: new Date(viewing.audit.createdAt).toLocaleString(),
        },
        {
          label: 'Updated',
          value: new Date(viewing.audit.updatedAt).toLocaleString(),
        },
      ]
    : []

  const optionsReady = !invoicesQuery.isPending

  return (
    <>
      <Header>
        <div className='me-auto text-sm font-medium text-muted-foreground'>
          Finance
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='school-data:write'
          title='Payments'
          description='Money received against an invoice; the server recalculates the invoice balance and status after every change.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add payment
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {paymentsQuery.isError ? (
              <ListError
                title='Payments could not be loaded.'
                message={normalizeApiError(paymentsQuery.error).message}
                onRetry={() => void paymentsQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                <DataTableToolbar
                  table={table}
                  showSearch={false}
                  filters={[
                    {
                      columnId: FILTER_IDS.school,
                      title: 'School',
                      options: schoolFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.invoice,
                      title: 'Invoice',
                      options: invoiceFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.status,
                      title: 'Status',
                      options: statusFilterOptions,
                    },
                  ]}
                />

                <div className='overflow-x-auto rounded-md border'>
                  <Table>
                    <TableHeader>
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => (
                            <TableHead
                              key={header.id}
                              colSpan={header.colSpan}
                              className={
                                header.column.columnDef.meta?.thClassName
                              }
                            >
                              {header.isPlaceholder
                                ? null
                                : flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                  )}
                            </TableHead>
                          ))}
                        </TableRow>
                      ))}
                    </TableHeader>
                    <TableBody>
                      {table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row) => (
                          <TableRow key={row.id}>
                            {row.getVisibleCells().map((cell) => (
                              <TableCell
                                key={cell.id}
                                className={
                                  cell.column.columnDef.meta?.tdClassName
                                }
                              >
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext()
                                )}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={columns.length}>
                            <ListEmpty message='No payments match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} payment
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <PaymentFormDialog
        open={formOpen}
        payment={editing}
        invoices={invoiceOptions}
        defaultInvoiceId={editing ? undefined : search.invoiceId}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Payment details'
        description='The receipt is the record of one transfer against an invoice.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete payment?'
        description={
          <>
            This removes{' '}
            <span className='font-mono'>{deleting?.fields.receiptNumber}</span>{' '}
            —{' '}
            {deleting
              ? formatMoney(deleting.fields.amount, deleting.fields.currency)
              : ''}{' '}
            against{' '}
            {deleting
              ? (invoiceLabels[deleting.fields.invoiceId] ??
                `invoice #${deleting.fields.invoiceId}`)
              : ''}
            . The invoice's balance goes back up by the same amount.
          </>
        }
        confirmLabel='Delete payment'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
