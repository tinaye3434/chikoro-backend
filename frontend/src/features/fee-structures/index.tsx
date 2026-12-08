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
import {
  createFeeStructure,
  deleteFeeStructure,
  listFeeStructures,
  updateFeeStructure,
  type FeeStructure,
  type FeeStructureInput,
} from '@/api/fee-structures'
import { listFeeTypeOptions, listSchoolOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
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
import { FEE_TABS } from '@/features/fees/tabs'
import { feeStructureColumns } from './columns'
import { FeeStructureFormDialog } from './fee-structure-form-dialog'
import {
  FEE_STRUCTURE_DEFAULT_PAGE_SIZE,
  FEE_STRUCTURE_DEFAULT_SORT,
  FEE_STRUCTURE_SORT_FIELDS,
  type FeeStructureSearch,
} from './search'

type Props = {
  search: FeeStructureSearch
  onSearchChange: (next: Partial<FeeStructureSearch>) => void
}

/**
 * The facet is keyed on the **column id**, so this constant is the single place
 * that ties the `?schoolId=` param to the column the toolbar filters on.
 */
const FILTER_IDS = {
  school: 'school',
} as const

export function FeeStructuresPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FeeStructure | null>(null)
  const [viewing, setViewing] = useState<FeeStructure | null>(null)
  const [deleting, setDeleting] = useState<FeeStructure | null>(null)

  const structuresQuery = useQuery({
    queryKey: queryKeys.feeStructures(search),
    queryFn: () => listFeeStructures(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const feeTypesQuery = useQuery({
    queryKey: queryKeys.feeTypeOptions,
    queryFn: listFeeTypeOptions,
  })

  const saveMutation = useSaveMutation<FeeStructureInput>({
    resourceKey: ['fee-structures'],
    create: createFeeStructure,
    update: updateFeeStructure,
    createdMessage: 'Fee structure created',
    updatedMessage: 'Fee structure updated',
  })
  const deleteMutation = useDeleteMutation<FeeStructure>({
    resourceKey: ['fee-structures'],
    remove: deleteFeeStructure,
    successMessage: 'Fee structure deleted',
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
      onSearchChange(next as Partial<FeeStructureSearch>)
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
        defaultPageSize: FEE_STRUCTURE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: FEE_STRUCTURE_SORT_FIELDS,
    fallbackSort: FEE_STRUCTURE_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(
    () =>
      search.schoolId
        ? [{ id: FILTER_IDS.school, value: [String(search.schoolId)] }]
        : [],
    [search.schoolId]
  )

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const selected = next.find(
      (filter) => filter.id === FILTER_IDS.school
    )?.value
    const raw = Array.isArray(selected) && selected.length ? selected[0] : ''
    const schoolId = Number(raw)
    onSearchChange({
      schoolId:
        raw !== '' && Number.isInteger(schoolId) && schoolId > 0
          ? schoolId
          : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      feeStructureColumns({
        onView: setViewing,
        onEdit: (structure) => {
          setEditing(structure)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = structuresQuery.data
  const structures = page?.content ?? []

  const table = useReactTable({
    data: structures,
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

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'School', value: viewing.fields.school.label },
        { label: 'Fee type', value: viewing.fields.feeType.label },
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

  const optionsReady = !schoolsQuery.isPending && !feeTypesQuery.isPending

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
          title='Fee structures'
          description='What each school is charged for a fee type, in its own currency.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add fee structure
          </Button>
        </PageHeading>

        <ModuleTabs value='/finance/fees/structures' tabs={FEE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {structuresQuery.isError ? (
              <ListError
                title='Fee structures could not be loaded.'
                message={normalizeApiError(structuresQuery.error).message}
                onRetry={() => void structuresQuery.refetch()}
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
                            <ListEmpty message='No fee structures match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} fee structure
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <FeeStructureFormDialog
        open={formOpen}
        structure={editing}
        schools={schoolsQuery.data ?? []}
        feeTypes={feeTypesQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Fee structure details'
        description='Full fee and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete fee structure?'
        description={
          <>
            This removes the{' '}
            {deleting
              ? formatMoney(deleting.fields.amount, deleting.fields.currency)
              : ''}{' '}
            charge for {deleting?.fields.feeType.label} at{' '}
            {deleting?.fields.school.label}. It can be recreated afterwards.
          </>
        }
        confirmLabel='Delete fee structure'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
