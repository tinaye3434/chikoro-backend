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
  createClassAcademicYear,
  deleteClassAcademicYear,
  listClassAcademicYears,
  updateClassAcademicYear,
  type ClassAcademicYear,
  type ClassAcademicYearInput,
} from '@/api/class-academic-years'
import { normalizeApiError } from '@/api/client'
import { listAcademicYearOptions, listSchoolClassOptions } from '@/api/lookups'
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
import { CLASS_TABS } from '@/features/classes/tabs'
import { ClassYearFormDialog } from './class-year-form-dialog'
import { classYearColumns } from './columns'
import {
  CLASS_YEAR_DEFAULT_PAGE_SIZE,
  CLASS_YEAR_DEFAULT_SORT,
  CLASS_YEAR_SORT_FIELDS,
  type ClassYearSearch,
} from './search'

type Props = {
  search: ClassYearSearch
  onSearchChange: (next: Partial<ClassYearSearch>) => void
}

export function ClassYearsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ClassAcademicYear | null>(null)
  const [viewing, setViewing] = useState<ClassAcademicYear | null>(null)
  const [deleting, setDeleting] = useState<ClassAcademicYear | null>(null)

  const classYearsQuery = useQuery({
    queryKey: queryKeys.classAcademicYears(search),
    queryFn: () => listClassAcademicYears(search),
  })
  const classesQuery = useQuery({
    queryKey: queryKeys.schoolClassOptions,
    queryFn: listSchoolClassOptions,
  })
  const academicYearsQuery = useQuery({
    queryKey: queryKeys.academicYearOptions,
    queryFn: listAcademicYearOptions,
  })

  const saveMutation = useSaveMutation<ClassAcademicYearInput>({
    resourceKey: ['class-academic-years'],
    create: createClassAcademicYear,
    update: updateClassAcademicYear,
    createdMessage: 'Class year created',
    updatedMessage: 'Class year updated',
  })
  const deleteMutation = useDeleteMutation<ClassAcademicYear>({
    resourceKey: ['class-academic-years'],
    remove: deleteClassAcademicYear,
    successMessage: 'Class year deleted',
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
      onSearchChange(next as Partial<ClassYearSearch>)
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
        defaultPageSize: CLASS_YEAR_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: CLASS_YEAR_SORT_FIELDS,
    fallbackSort: CLASS_YEAR_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.schoolClassId)
      filters.push({ id: 'schoolClass', value: [String(search.schoolClassId)] })
    if (search.academicYearId)
      filters.push({
        id: 'academicYear.startDate',
        value: [String(search.academicYearId)],
      })
    return filters
  }, [search.academicYearId, search.schoolClassId])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const readId = (id: string) => {
      const selected = next.find((filter) => filter.id === id)?.value
      return Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    }
    const schoolClassId = readId('schoolClass')
    const academicYearId = readId('academicYear.startDate')
    onSearchChange({
      schoolClassId: Number.isInteger(schoolClassId)
        ? schoolClassId
        : undefined,
      academicYearId: Number.isInteger(academicYearId)
        ? academicYearId
        : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      classYearColumns({
        onView: setViewing,
        onEdit: (classYear) => {
          setEditing(classYear)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = classYearsQuery.data
  const classYears = page?.content ?? []

  const table = useReactTable({
    data: classYears,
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

  const classOptions = (classesQuery.data ?? []).map((schoolClass) => ({
    label: schoolClass.label,
    value: String(schoolClass.id),
  }))
  const academicYearOptions = (academicYearsQuery.data ?? []).map((year) => ({
    label: year.label,
    value: String(year.id),
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Class', value: viewing.fields.schoolClass.label },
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

  const optionsReady = !classesQuery.isPending && !academicYearsQuery.isPending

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
          permission='school-data:write'
          title='Class years'
          description='Each row puts one class into one academic year. Offerings and enrolments hang off it; the study year lives on each enrolment.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add class year
          </Button>
        </PageHeading>

        <ModuleTabs value='/academics/classes/class-years' tabs={CLASS_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {classYearsQuery.isError ? (
              <ListError
                title='Class years could not be loaded.'
                message={normalizeApiError(classYearsQuery.error).message}
                onRetry={() => void classYearsQuery.refetch()}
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
                      columnId: 'schoolClass',
                      title: 'Class',
                      options: classOptions,
                    },
                    {
                      columnId: 'academicYear.startDate',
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
                            <ListEmpty message='No class years match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} class year
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <ClassYearFormDialog
        open={formOpen}
        classYear={editing}
        schoolClasses={classesQuery.data ?? []}
        academicYears={academicYearsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Class year details'
        description='Full class year and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete class year?'
        description={
          <>
            This will remove the {deleting?.fields.academicYear.label} run of{' '}
            {deleting?.fields.schoolClass.label} from active records. Offerings
            and enrolments that reference it keep working, but it disappears
            from every option list.
          </>
        }
        confirmLabel='Delete class year'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
