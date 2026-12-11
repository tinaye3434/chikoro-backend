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
import { listAcademicYearOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  createTerm,
  deleteTerm,
  listTerms,
  updateTerm,
  type Term,
  type TermInput,
} from '@/api/terms'
import { formatIsoDate } from '@/lib/dates'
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
import { ACADEMIC_YEAR_TABS } from '@/features/academic-years/tabs'
import { termColumns } from './columns'
import {
  TERM_DEFAULT_PAGE_SIZE,
  TERM_DEFAULT_SORT,
  TERM_SORT_FIELDS,
  type TermSearch,
} from './search'
import { TermFormDialog } from './term-form-dialog'

type Props = {
  search: TermSearch
  onSearchChange: (next: Partial<TermSearch>) => void
}

export function TermsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Term | null>(null)
  const [viewing, setViewing] = useState<Term | null>(null)
  const [deleting, setDeleting] = useState<Term | null>(null)

  const termsQuery = useQuery({
    queryKey: queryKeys.terms(search),
    queryFn: () => listTerms(search),
  })
  const academicYearsQuery = useQuery({
    queryKey: queryKeys.academicYearOptions,
    queryFn: listAcademicYearOptions,
  })

  const saveMutation = useSaveMutation<TermInput>({
    resourceKey: ['terms'],
    create: createTerm,
    update: updateTerm,
    createdMessage: 'Term created',
    updatedMessage: 'Term updated',
  })
  const deleteMutation = useDeleteMutation<Term>({
    resourceKey: ['terms'],
    remove: deleteTerm,
    successMessage: 'Term deleted',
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
      onSearchChange(next as Partial<TermSearch>)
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
        defaultPageSize: TERM_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: TERM_SORT_FIELDS,
    fallbackSort: TERM_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(
    () =>
      search.academicYearId
        ? [{ id: 'academicYear', value: [String(search.academicYearId)] }]
        : [],
    [search.academicYearId]
  )

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const selected = next.find((filter) => filter.id === 'academicYear')?.value
    const academicYearId =
      Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    onSearchChange({
      academicYearId: Number.isInteger(academicYearId)
        ? academicYearId
        : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      termColumns({
        onView: setViewing,
        onEdit: (term) => {
          setEditing(term)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = termsQuery.data
  const terms = page?.content ?? []

  const table = useReactTable({
    data: terms,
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

  const academicYearOptions = (academicYearsQuery.data ?? []).map((year) => ({
    label: year.label,
    value: String(year.id),
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Name', value: viewing.fields.name },
        { label: 'Term number', value: viewing.fields.termNumber },
        { label: 'Starts', value: formatIsoDate(viewing.fields.startDate) },
        { label: 'Ends', value: formatIsoDate(viewing.fields.endDate) },
        { label: 'Academic year', value: viewing.fields.academicYear.label },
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
          Academic administration
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='catalogue:write'
          title='Terms'
          description='Divide each academic year into terms that attendance and results hang off.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={academicYearsQuery.isPending}
          >
            <Plus />
            Add term
          </Button>
        </PageHeading>

        <ModuleTabs
          value='/academics/academic-years/terms'
          tabs={ACADEMIC_YEAR_TABS}
        />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {termsQuery.isError ? (
              <ListError
                title='Terms could not be loaded.'
                message={normalizeApiError(termsQuery.error).message}
                onRetry={() => void termsQuery.refetch()}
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
                      columnId: 'academicYear',
                      title: 'Academic year',
                      options: academicYearOptions,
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
                            <ListEmpty message='No terms match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} term
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <TermFormDialog
        open={formOpen}
        term={editing}
        academicYears={academicYearsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Term details'
        description='Full term and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete term?'
        description={
          <>
            This will remove {deleting?.fields.name} from active term records.
            Attendance sessions and results that reference it keep working, but
            the term disappears from every option list.
          </>
        }
        confirmLabel='Delete term'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
