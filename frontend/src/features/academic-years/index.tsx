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
import {
  createAcademicYear,
  deleteAcademicYear,
  listAcademicYears,
  updateAcademicYear,
  type AcademicYear,
  type AcademicYearInput,
} from '@/api/academic-years'
import { normalizeApiError } from '@/api/client'
import { listSchoolOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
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
import { AcademicYearFormDialog } from './academic-year-form-dialog'
import { academicYearColumns } from './columns'
import {
  ACADEMIC_YEAR_DEFAULT_PAGE_SIZE,
  ACADEMIC_YEAR_DEFAULT_SORT,
  ACADEMIC_YEAR_SORT_FIELDS,
  type AcademicYearSearch,
} from './search'
import { ACADEMIC_YEAR_TABS } from './tabs'

type Props = {
  search: AcademicYearSearch
  onSearchChange: (next: Partial<AcademicYearSearch>) => void
}

export function AcademicYearsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AcademicYear | null>(null)
  const [viewing, setViewing] = useState<AcademicYear | null>(null)
  const [deleting, setDeleting] = useState<AcademicYear | null>(null)

  const academicYearsQuery = useQuery({
    queryKey: queryKeys.academicYears(search),
    queryFn: () => listAcademicYears(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })

  const saveMutation = useSaveMutation<AcademicYearInput>({
    resourceKey: ['academic-years'],
    create: createAcademicYear,
    update: updateAcademicYear,
    createdMessage: 'Academic year created',
    updatedMessage: 'Academic year updated',
  })
  const deleteMutation = useDeleteMutation<AcademicYear>({
    resourceKey: ['academic-years'],
    remove: deleteAcademicYear,
    successMessage: 'Academic year deleted',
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
      onSearchChange(next as Partial<AcademicYearSearch>)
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
        defaultPageSize: ACADEMIC_YEAR_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ACADEMIC_YEAR_SORT_FIELDS,
    fallbackSort: ACADEMIC_YEAR_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(
    () =>
      search.schoolId
        ? [{ id: 'school', value: [String(search.schoolId)] }]
        : [],
    [search.schoolId]
  )

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const selected = next.find((filter) => filter.id === 'school')?.value
    const schoolId =
      Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    onSearchChange({
      schoolId: Number.isInteger(schoolId) ? schoolId : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      academicYearColumns({
        onView: setViewing,
        onEdit: (academicYear) => {
          setEditing(academicYear)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = academicYearsQuery.data
  const academicYears = page?.content ?? []

  const table = useReactTable({
    data: academicYears,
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

  const schoolOptions = (schoolsQuery.data ?? []).map((school) => ({
    label: school.label,
    value: String(school.id),
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Name', value: viewing.fields.name },
        { label: 'Starts', value: formatIsoDate(viewing.fields.startDate) },
        { label: 'Ends', value: formatIsoDate(viewing.fields.endDate) },
        { label: 'School', value: viewing.fields.school.label },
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
          title='Academic years'
          description='Manage the school years that terms, classes and enrolments hang off.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={schoolsQuery.isPending}
          >
            <Plus />
            Add academic year
          </Button>
        </PageHeading>

        <ModuleTabs
          value='/academics/academic-years'
          tabs={ACADEMIC_YEAR_TABS}
        />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {academicYearsQuery.isError ? (
              <ListError
                title='Academic years could not be loaded.'
                message={normalizeApiError(academicYearsQuery.error).message}
                onRetry={() => void academicYearsQuery.refetch()}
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
                      columnId: 'school',
                      title: 'School',
                      options: schoolOptions,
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
                            <ListEmpty message='No academic years match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} academic year
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <AcademicYearFormDialog
        open={formOpen}
        academicYear={editing}
        schools={schoolsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Academic year details'
        description='Full academic year and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete academic year?'
        description={
          <>
            This will remove {deleting?.fields.name} from active academic year
            records. Terms and classes that reference it keep working, but the
            year disappears from every option list.
          </>
        }
        confirmLabel='Delete academic year'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
