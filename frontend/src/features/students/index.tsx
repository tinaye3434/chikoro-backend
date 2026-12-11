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
import { listSchoolOptions, listUserOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
  type Student,
  type StudentInput,
} from '@/api/students'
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
import { studentColumns } from './columns'
import {
  STUDENT_DEFAULT_PAGE_SIZE,
  STUDENT_DEFAULT_SORT,
  STUDENT_SORT_FIELDS,
  type StudentSearch,
} from './search'
import { StudentFormDialog } from './student-form-dialog'

type Props = {
  search: StudentSearch
  onSearchChange: (next: Partial<StudentSearch>) => void
}

export function StudentsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [viewing, setViewing] = useState<Student | null>(null)
  const [deleting, setDeleting] = useState<Student | null>(null)

  const studentsQuery = useQuery({
    queryKey: queryKeys.students(search),
    queryFn: () => listStudents(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const usersQuery = useQuery({
    queryKey: queryKeys.userOptions,
    queryFn: listUserOptions,
  })

  const saveMutation = useSaveMutation<StudentInput>({
    resourceKey: ['students'],
    create: createStudent,
    update: updateStudent,
    createdMessage: 'Student created',
    updatedMessage: 'Student updated',
  })
  const deleteMutation = useDeleteMutation<Student>({
    resourceKey: ['students'],
    remove: deleteStudent,
    successMessage: 'Student deleted',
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
      onSearchChange(next as Partial<StudentSearch>)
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
        defaultPageSize: STUDENT_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: STUDENT_SORT_FIELDS,
    fallbackSort: STUDENT_DEFAULT_SORT,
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
      studentColumns({
        onView: setViewing,
        onEdit: (student) => {
          setEditing(student)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = studentsQuery.data
  const students = page?.content ?? []

  const table = useReactTable({
    data: students,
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
        { label: 'Student number', value: viewing.fields.studentNumber },
        {
          label: 'Name',
          value: `${viewing.fields.firstName} ${viewing.fields.surname}`,
        },
        { label: 'Email', value: viewing.fields.email },
        { label: 'Phone', value: viewing.fields.phoneNumber || '—' },
        { label: 'Address', value: viewing.fields.address || '—' },
        { label: 'School', value: viewing.fields.school.label },
        { label: 'User account', value: viewing.fields.user.label },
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
          Student administration
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='school-data:write'
          title='Students'
          description='Manage student profiles and their linked school accounts.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={schoolsQuery.isPending || usersQuery.isPending}
          >
            <Plus />
            Add student
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {studentsQuery.isError ? (
              <ListError
                title='Students could not be loaded.'
                message={normalizeApiError(studentsQuery.error).message}
                onRetry={() => void studentsQuery.refetch()}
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
                            <ListEmpty message='No students match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} student
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <StudentFormDialog
        open={formOpen}
        student={editing}
        schools={schoolsQuery.data ?? []}
        users={usersQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Student details'
        description='Full student and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete student?'
        description={
          <>
            This will remove {deleting?.fields.firstName}{' '}
            {deleting?.fields.surname} from active student records. This action
            cannot be undone from the frontend.
          </>
        }
        confirmLabel='Delete student'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
