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
import { INVOICE_STATUSES, type InvoiceStatus } from '@/api/invoice-status'
import {
  createInvoice,
  deleteInvoice,
  listInvoices,
  updateInvoice,
  type Invoice,
  type InvoiceInput,
} from '@/api/invoices'
import {
  listFeeTypeOptions,
  listSchoolOptions,
  listStudentOptions,
  listTermOptions,
} from '@/api/lookups'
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
  ModuleTabs,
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
import { invoiceColumns } from './columns'
import { InvoiceFormDialog } from './invoice-form-dialog'
import { INVOICE_STATUS_LABELS } from './schema'
import {
  INVOICE_DEFAULT_PAGE_SIZE,
  INVOICE_DEFAULT_SORT,
  INVOICE_SORT_FIELDS,
  type InvoiceSearch,
} from './search'
import { INVOICE_TABS } from './tabs'

type Props = {
  search: InvoiceSearch
  onSearchChange: (next: Partial<InvoiceSearch>) => void
}

/**
 * The facets are keyed on the **column id**, so this constant is the single place
 * that ties a `?studentId=`-style param to the column the toolbar filters on.
 * All four are real columns because the toolbar needs one to hang a facet on.
 */
const FILTER_IDS = {
  school: 'school',
  student: 'student',
  term: 'term',
  status: 'status',
} as const

export function InvoicesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Invoice | null>(null)
  const [viewing, setViewing] = useState<Invoice | null>(null)
  const [deleting, setDeleting] = useState<Invoice | null>(null)

  const invoicesQuery = useQuery({
    queryKey: queryKeys.invoices(search),
    queryFn: () => listInvoices(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const studentsQuery = useQuery({
    queryKey: queryKeys.studentOptions,
    queryFn: listStudentOptions,
  })
  const termsQuery = useQuery({
    queryKey: queryKeys.termOptions,
    queryFn: listTermOptions,
  })
  const feeTypesQuery = useQuery({
    queryKey: queryKeys.feeTypeOptions,
    queryFn: listFeeTypeOptions,
  })

  const saveMutation = useSaveMutation<InvoiceInput>({
    resourceKey: ['invoices'],
    create: createInvoice,
    update: updateInvoice,
    createdMessage: 'Invoice created',
    updatedMessage: 'Invoice updated',
  })
  const deleteMutation = useDeleteMutation<Invoice>({
    resourceKey: ['invoices'],
    remove: deleteInvoice,
    successMessage: 'Invoice deleted',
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
      onSearchChange(next as Partial<InvoiceSearch>)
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
        defaultPageSize: INVOICE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: INVOICE_SORT_FIELDS,
    fallbackSort: INVOICE_DEFAULT_SORT,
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
    if (search.studentId)
      filters.push({
        id: FILTER_IDS.student,
        value: [String(search.studentId)],
      })
    if (search.termId)
      filters.push({ id: FILTER_IDS.term, value: [String(search.termId)] })
    if (search.status)
      filters.push({ id: FILTER_IDS.status, value: [search.status] })
    return filters
  }, [search.schoolId, search.studentId, search.termId, search.status])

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
      studentId: idFor(FILTER_IDS.student),
      termId: idFor(FILTER_IDS.term),
      status: parseOptionalEnum<InvoiceStatus>(
        selected(FILTER_IDS.status),
        INVOICE_STATUSES
      ),
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      invoiceColumns({
        onView: setViewing,
        onEdit: (invoice) => {
          setEditing(invoice)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = invoicesQuery.data
  const invoices = page?.content ?? []

  const table = useReactTable({
    data: invoices,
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
  const studentFilterOptions = (studentsQuery.data ?? []).map((student) => ({
    label: student.label,
    value: String(student.id),
  }))
  const termFilterOptions = (termsQuery.data ?? []).map((term) => ({
    label: term.label,
    value: String(term.id),
  }))
  const statusFilterOptions = INVOICE_STATUSES.map((status) => ({
    label: INVOICE_STATUS_LABELS[status],
    value: status,
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Invoice', value: viewing.invoiceNumber },
        { label: 'Student', value: viewing.student.label },
        { label: 'School', value: viewing.school.label },
        { label: 'Term', value: viewing.term.label },
        {
          label: 'Status',
          value: INVOICE_STATUS_LABELS[viewing.status],
        },
        {
          label: 'Currency',
          value: CURRENCY_LABELS[viewing.currency],
        },
        {
          label: 'Total',
          value: formatMoney(viewing.totalAmount, viewing.currency),
        },
        {
          label: 'Paid',
          value: formatMoney(viewing.amountPaid, viewing.currency),
        },
        {
          label: 'Balance',
          value: formatMoney(viewing.balance, viewing.currency),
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

  const optionsReady =
    !studentsQuery.isPending &&
    !termsQuery.isPending &&
    !feeTypesQuery.isPending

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
          title='Invoices'
          description='What a student is billed per term; totals, payments and status are derived by the server.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add invoice
          </Button>
        </PageHeading>

        <ModuleTabs value='/finance/invoices' tabs={INVOICE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {invoicesQuery.isError ? (
              <ListError
                title='Invoices could not be loaded.'
                message={normalizeApiError(invoicesQuery.error).message}
                onRetry={() => void invoicesQuery.refetch()}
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
                      columnId: FILTER_IDS.student,
                      title: 'Student',
                      options: studentFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.term,
                      title: 'Term',
                      options: termFilterOptions,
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
                            <ListEmpty message='No invoices match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} invoice
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <InvoiceFormDialog
        open={formOpen}
        invoice={editing}
        students={studentsQuery.data ?? []}
        terms={termsQuery.data ?? []}
        feeTypes={feeTypesQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Invoice details'
        description='Totals and status are derived by the server; the lines below are what it summed.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        {viewing ? (
          <div className='space-y-2'>
            <h3 className='text-sm font-medium'>Line items</h3>
            <div className='overflow-hidden rounded-md border'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fee type</TableHead>
                    <TableHead className='text-right'>Quantity</TableHead>
                    <TableHead className='text-right'>Unit price</TableHead>
                    <TableHead className='text-right'>Line total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewing.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.feeType.label}</TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {item.quantity}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {formatMoney(item.unitPrice, viewing.currency)}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {formatMoney(item.amount, viewing.currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className='text-right text-sm font-medium tabular-nums'>
              Total {formatMoney(viewing.totalAmount, viewing.currency)}
            </p>
          </div>
        ) : null}
      </RecordDetailsDialog>
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete invoice?'
        description={
          <>
            This removes{' '}
            <span className='font-mono'>{deleting?.invoiceNumber}</span> —{' '}
            {deleting
              ? formatMoney(deleting.totalAmount, deleting.currency)
              : ''}{' '}
            billed to {deleting?.student.label}. It can be recreated afterwards.
          </>
        }
        confirmLabel='Delete invoice'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
