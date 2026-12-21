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
import { listClassYearOptions, listStudentOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  ENROLLMENT_STATUSES,
  createStudentEnrollment,
  deleteStudentEnrollment,
  listStudentEnrollments,
  updateStudentEnrollment,
  type StudentEnrollment,
  type StudentEnrollmentInput,
} from '@/api/student-enrollments'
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
import { enrollmentColumns } from './columns'
import { EnrollmentFormDialog } from './enrollment-form-dialog'
import { ENROLLMENT_STATUS_LABELS } from './schema'
import {
  ENROLLMENT_DEFAULT_PAGE_SIZE,
  ENROLLMENT_DEFAULT_SORT,
  ENROLLMENT_SORT_FIELDS,
  type EnrollmentSearch,
} from './search'

type Props = {
  search: EnrollmentSearch
  onSearchChange: (next: Partial<EnrollmentSearch>) => void
}

/**
 * The faceted filters are keyed on **column ids**, so this map is the single
 * place that ties the URL param to the column the toolbar filters on.
 */
const FILTER_IDS = {
  student: 'student',
  classYear: 'classAcademicYear',
  status: 'status',
} as const

export function EnrollmentsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<StudentEnrollment | null>(null)
  const [viewing, setViewing] = useState<StudentEnrollment | null>(null)
  const [deleting, setDeleting] = useState<StudentEnrollment | null>(null)

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.studentEnrollments(search),
    queryFn: () => listStudentEnrollments(search),
  })
  const studentsQuery = useQuery({
    queryKey: queryKeys.studentOptions,
    queryFn: listStudentOptions,
  })
  const classYearsQuery = useQuery({
    queryKey: queryKeys.classYearOptions,
    queryFn: listClassYearOptions,
  })

  const saveMutation = useSaveMutation<StudentEnrollmentInput>({
    resourceKey: ['student-enrollments'],
    create: createStudentEnrollment,
    update: updateStudentEnrollment,
    createdMessage: 'Enrollment created',
    updatedMessage: 'Enrollment updated',
  })
  const deleteMutation = useDeleteMutation<StudentEnrollment>({
    resourceKey: ['student-enrollments'],
    remove: deleteStudentEnrollment,
    successMessage: 'Enrollment deleted',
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
      onSearchChange(next as Partial<EnrollmentSearch>)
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
        defaultPageSize: ENROLLMENT_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ENROLLMENT_SORT_FIELDS,
    fallbackSort: ENROLLMENT_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.studentId)
      filters.push({
        id: FILTER_IDS.student,
        value: [String(search.studentId)],
      })
    if (search.classAcademicYearId)
      filters.push({
        id: FILTER_IDS.classYear,
        value: [String(search.classAcademicYearId)],
      })
    if (search.status)
      filters.push({ id: FILTER_IDS.status, value: [search.status] })
    return filters
  }, [search.studentId, search.classAcademicYearId, search.status])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const readId = (id: string) => {
      const selected = next.find((filter) => filter.id === id)?.value
      return Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    }
    const readStatus = () => {
      const selected = next.find(
        (filter) => filter.id === FILTER_IDS.status
      )?.value
      const value = Array.isArray(selected) ? selected[0] : undefined
      return ENROLLMENT_STATUSES.find((status) => status === value)
    }
    const studentId = readId(FILTER_IDS.student)
    const classAcademicYearId = readId(FILTER_IDS.classYear)
    onSearchChange({
      studentId: Number.isInteger(studentId) ? studentId : undefined,
      classAcademicYearId: Number.isInteger(classAcademicYearId)
        ? classAcademicYearId
        : undefined,
      status: readStatus(),
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      enrollmentColumns({
        onView: setViewing,
        onEdit: (enrollment) => {
          setEditing(enrollment)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = enrollmentsQuery.data
  const enrollments = page?.content ?? []

  const table = useReactTable({
    data: enrollments,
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

  const studentFilterOptions = (studentsQuery.data ?? []).map((student) => ({
    label: student.label,
    value: String(student.id),
  }))
  const classYearFilterOptions = (classYearsQuery.data ?? []).map((year) => ({
    label: year.label,
    value: String(year.id),
  }))
  const statusFilterOptions = ENROLLMENT_STATUSES.map((status) => ({
    label: ENROLLMENT_STATUS_LABELS[status],
    value: status,
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Student number', value: viewing.fields.student.label },
        { label: 'Class', value: viewing.fields.classAcademicYear.label },
        { label: 'Study year', value: viewing.fields.studyYear },
        {
          label: 'Enrolled on',
          value: formatIsoDate(viewing.fields.enrollmentDate),
        },
        {
          label: 'Status',
          value: ENROLLMENT_STATUS_LABELS[viewing.fields.status],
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

  const optionsReady = !studentsQuery.isPending && !classYearsQuery.isPending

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
          title='Enrollments'
          description='Which student sits in which class year, at which level, and where that stands.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add enrollment
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {enrollmentsQuery.isError ? (
              <ListError
                title='Enrollments could not be loaded.'
                message={normalizeApiError(enrollmentsQuery.error).message}
                onRetry={() => void enrollmentsQuery.refetch()}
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
                      columnId: FILTER_IDS.student,
                      title: 'Student',
                      options: studentFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.classYear,
                      title: 'Class year',
                      options: classYearFilterOptions,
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
                            <ListEmpty message='No enrollments match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} enrollment
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <EnrollmentFormDialog
        open={formOpen}
        enrollment={editing}
        students={studentsQuery.data ?? []}
        classYears={classYearsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Enrollment details'
        description='Full enrollment and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete enrollment?'
        description={
          <>
            This removes student {deleting?.fields.student.label} from{' '}
            {deleting?.fields.classAcademicYear.label}. Attendance and results
            already recorded keep working, but the enrollment disappears from
            every option list.
          </>
        }
        confirmLabel='Delete enrollment'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
