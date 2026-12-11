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
  listAcademicYearOptions,
  listProgrammeOptions,
  listSchoolOptions,
} from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  createSchoolClass,
  deleteSchoolClass,
  listSchoolClasses,
  updateSchoolClass,
  type SchoolClass,
  type SchoolClassInput,
} from '@/api/school-classes'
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
import { ClassFormDialog } from './class-form-dialog'
import { classColumns } from './columns'
import {
  CLASS_DEFAULT_PAGE_SIZE,
  CLASS_DEFAULT_SORT,
  CLASS_SORT_FIELDS,
  type ClassSearch,
} from './search'
import { CLASS_TABS } from './tabs'

type Props = {
  search: ClassSearch
  onSearchChange: (next: Partial<ClassSearch>) => void
}

export function ClassesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<SchoolClass | null>(null)
  const [viewing, setViewing] = useState<SchoolClass | null>(null)
  const [deleting, setDeleting] = useState<SchoolClass | null>(null)

  const classesQuery = useQuery({
    queryKey: queryKeys.schoolClasses(search),
    queryFn: () => listSchoolClasses(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const programmesQuery = useQuery({
    queryKey: queryKeys.programmeOptions,
    queryFn: listProgrammeOptions,
  })
  const academicYearsQuery = useQuery({
    queryKey: queryKeys.academicYearOptions,
    queryFn: listAcademicYearOptions,
  })

  const saveMutation = useSaveMutation<SchoolClassInput>({
    resourceKey: ['school-classes'],
    create: createSchoolClass,
    update: updateSchoolClass,
    createdMessage: 'Class created',
    updatedMessage: 'Class updated',
  })
  const deleteMutation = useDeleteMutation<SchoolClass>({
    resourceKey: ['school-classes'],
    remove: deleteSchoolClass,
    successMessage: 'Class deleted',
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
      onSearchChange(next as Partial<ClassSearch>)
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
        defaultPageSize: CLASS_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: CLASS_SORT_FIELDS,
    fallbackSort: CLASS_DEFAULT_SORT,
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
      classColumns({
        onView: setViewing,
        onEdit: (schoolClass) => {
          setEditing(schoolClass)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = classesQuery.data
  const classes = page?.content ?? []

  const table = useReactTable({
    data: classes,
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
        { label: 'School', value: viewing.fields.school.label },
        { label: 'Programme', value: viewing.fields.programme.label },
        { label: 'Runs from', value: viewing.fields.startAcademicYear.label },
        { label: 'Runs to', value: viewing.fields.endAcademicYear.label },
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
    !schoolsQuery.isPending &&
    !programmesQuery.isPending &&
    !academicYearsQuery.isPending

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
          title='Classes'
          description='Manage the classes a programme runs, and the academic years each one covers.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add class
          </Button>
        </PageHeading>

        <ModuleTabs value='/academics/classes' tabs={CLASS_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {classesQuery.isError ? (
              <ListError
                title='Classes could not be loaded.'
                message={normalizeApiError(classesQuery.error).message}
                onRetry={() => void classesQuery.refetch()}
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
                            <ListEmpty message='No classes match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} class
                    {page.totalElements === 1 ? '' : 'es'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <ClassFormDialog
        open={formOpen}
        schoolClass={editing}
        schools={schoolsQuery.data ?? []}
        programmes={programmesQuery.data ?? []}
        academicYears={academicYearsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Class details'
        description='Full class and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete class?'
        description={
          <>
            This will remove {deleting?.fields.name} from active class records.
            Class years and offerings that reference it keep working, but the
            class disappears from every option list.
          </>
        }
        confirmLabel='Delete class'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
