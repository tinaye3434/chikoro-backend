import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import {
  createFeeType,
  deleteFeeType,
  listFeeTypes,
  updateFeeType,
  type FeeType,
  type FeeTypeInput,
} from '@/api/fee-types'
import { queryKeys } from '@/api/query-keys'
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
import { FEE_TABS } from '@/features/fees/tabs'
import { feeTypeColumns } from './columns'
import { FeeTypeFormDialog } from './fee-type-form-dialog'
import {
  FEE_TYPE_DEFAULT_PAGE_SIZE,
  FEE_TYPE_DEFAULT_SORT,
  FEE_TYPE_SORT_FIELDS,
  type FeeTypeSearch,
} from './search'

type Props = {
  search: FeeTypeSearch
  onSearchChange: (next: Partial<FeeTypeSearch>) => void
}

export function FeeTypesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FeeType | null>(null)
  const [viewing, setViewing] = useState<FeeType | null>(null)
  const [deleting, setDeleting] = useState<FeeType | null>(null)

  const feeTypesQuery = useQuery({
    queryKey: queryKeys.feeTypes(search),
    queryFn: () => listFeeTypes(search),
  })

  const saveMutation = useSaveMutation<FeeTypeInput>({
    resourceKey: ['fee-types'],
    create: createFeeType,
    update: updateFeeType,
    createdMessage: 'Fee type created',
    updatedMessage: 'Fee type updated',
  })
  const deleteMutation = useDeleteMutation<FeeType>({
    resourceKey: ['fee-types'],
    remove: deleteFeeType,
    successMessage: 'Fee type deleted',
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
      onSearchChange(next as Partial<FeeTypeSearch>)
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
        defaultPageSize: FEE_TYPE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: FEE_TYPE_SORT_FIELDS,
    fallbackSort: FEE_TYPE_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      feeTypeColumns({
        onView: setViewing,
        onEdit: (feeType) => {
          setEditing(feeType)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = feeTypesQuery.data
  const feeTypes = page?.content ?? []

  const table = useReactTable({
    data: feeTypes,
    columns,
    state: { pagination, sorting },
    pageCount: page?.totalPages ?? 0,
    manualPagination: true,
    manualSorting: true,
    onPaginationChange,
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
  })

  // Deleting the last row of the last page leaves `?page=` dangling.
  const totalPages = page?.totalPages
  useEffect(() => {
    if (totalPages !== undefined) {
      ensurePageInRange(totalPages, { resetTo: 'last' })
    }
  }, [ensurePageInRange, totalPages])

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Code', value: viewing.fields.code },
        { label: 'Name', value: viewing.fields.name },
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
          permission='catalogue:write'
          title='Fee types'
          description='The catalogue of charges a fee structure can be built from.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add fee type
          </Button>
        </PageHeading>

        <ModuleTabs value='/finance/fees' tabs={FEE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {feeTypesQuery.isError ? (
              <ListError
                title='Fee types could not be loaded.'
                message={normalizeApiError(feeTypesQuery.error).message}
                onRetry={() => void feeTypesQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                {/* `/api/fee-types` has no filters, so the toolbar only carries column visibility. */}
                <DataTableToolbar table={table} showSearch={false} />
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
                            <ListEmpty message='No fee types yet. Add the first one to get started.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} fee type
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <FeeTypeFormDialog
        open={formOpen}
        feeType={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Fee type details'
        description='Full fee type and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete fee type?'
        description={
          <>
            This will remove {deleting?.fields.code} from the fee type
            catalogue. Fee structures that charge it keep working, but the fee
            type disappears from every option list.
          </>
        }
        confirmLabel='Delete fee type'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
