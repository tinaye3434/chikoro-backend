import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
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
  listAllClassOptions,
  listProgrammeOptions,
  listStudentOptions,
} from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  ENROLLMENT_STATUSES,
  createStudentEnrollment,
  getEnrollmentHistory,
  listStudentEnrollments,
  reenrollStudent,
  updateStudentEnrollment,
  type StudentEnrollment,
  type StudentEnrollmentInput,
} from '@/api/student-enrollments'
import { formatIsoDate, toIsoDate } from '@/lib/dates'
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
  ListEmpty,
  ListError,
  ListSkeleton,
  PageHeading,
  ModuleTabs,
  RecordDetailsDialog,
  useSaveMutation,
  type DetailRow,
} from '@/components/crud'
import { Can } from '@/components/crud/can'
import { DataTablePagination, DataTableToolbar } from '@/components/data-table'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { enrollmentColumns } from './columns'
import { EnrollmentActions } from './enrollment-actions'
import { EnrollmentFormDialog } from './enrollment-form-dialog'
import { ENROLLMENT_STATUS_LABELS } from './schema'
import {
  ENROLLMENT_DEFAULT_PAGE_SIZE,
  ENROLLMENT_DEFAULT_SORT,
  ENROLLMENT_SORT_FIELDS,
  type EnrollmentSearch,
} from './search'
import { ENROLLMENT_TABS } from './tabs'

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
  programme: 'programme',
  academicYear: 'academicYear',
  status: 'status',
} as const

export function EnrollmentsPage({ search, onSearchChange }: Props) {
  const navigateToBulk = useNavigate()
  const [formOpen, setFormOpen] = useState(false)
  const [viewing, setViewing] = useState<StudentEnrollment | null>(null)
  const [reEnrolling, setReEnrolling] = useState<StudentEnrollment | null>(null)

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.studentEnrollments(search),
    queryFn: () => listStudentEnrollments(search),
  })
  const studentsQuery = useQuery({
    queryKey: queryKeys.studentOptions,
    queryFn: listStudentOptions,
  })
  const academicYearsQuery = useQuery({
    queryKey: queryKeys.academicYearOptions,
    queryFn: listAcademicYearOptions,
  })
  const programmesQuery = useQuery({
    queryKey: queryKeys.programmeOptions,
    queryFn: listProgrammeOptions,
  })
  const historyQuery = useQuery({
    queryKey: ['student-enrollment-history', viewing?.id],
    queryFn: () => getEnrollmentHistory(viewing!.id),
    enabled: !!viewing,
  })
  const classesQuery = useQuery({
    queryKey: ['school-classes', 'options'],
    queryFn: listAllClassOptions,
  })

  const saveMutation = useSaveMutation<StudentEnrollmentInput>({
    resourceKey: ['student-enrollments'],
    create: (input) =>
      input.previousEnrollmentId
        ? reenrollStudent(input.previousEnrollmentId, input)
        : createStudentEnrollment(input),
    update: updateStudentEnrollment,
    createdMessage: 'Enrollment created',
    updatedMessage: 'Enrollment updated',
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
    if (search.academicYearId)
      filters.push({
        id: FILTER_IDS.academicYear,
        value: [String(search.academicYearId)],
      })
    if (search.status)
      filters.push({ id: FILTER_IDS.status, value: [search.status] })
    return filters
  }, [search.studentId, search.academicYearId, search.status])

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
    const academicYearId = readId(FILTER_IDS.academicYear)
    onSearchChange({
      studentId: Number.isInteger(studentId) ? studentId : undefined,
      academicYearId: Number.isInteger(academicYearId)
        ? academicYearId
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
  const programmeFilterOptions = (programmesQuery.data ?? []).map(
    (programme) => ({
      label: programme.label,
      value: String(programme.id),
    })
  )
  const academicYearFilterOptions = (academicYearsQuery.data ?? []).map(
    (year) => ({
      label: year.label,
      value: String(year.id),
    })
  )
  const statusFilterOptions = ENROLLMENT_STATUSES.map((status) => ({
    label: ENROLLMENT_STATUS_LABELS[status],
    value: status,
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Student number', value: viewing.fields.student.label },
        { label: 'Programme', value: viewing.fields.programme.label },
        { label: 'Academic year', value: viewing.fields.academicYear.label },
        { label: 'Study year', value: viewing.fields.studyYear },
        { label: 'Class', value: viewing.fields.schoolClassName },
        ...(viewing.fields.progression
          ? [{ label: 'Progression', value: viewing.fields.progression.status }]
          : []),
        ...(historyQuery.data?.assignments.map((assignment) => ({
          label: `Class history (${formatIsoDate(assignment.startDate)})`,
          value: `${assignment.schoolClass.label}${assignment.endDate ? ` · through ${formatIsoDate(assignment.endDate)}` : ' · current'}`,
        })) ?? []),
        ...(historyQuery.data?.years.map((year) => ({
          label: `Academic year ${year.fields.academicYear.label}`,
          value: (
            <span className='flex items-center gap-2'>
              Study year {year.fields.studyYear} ·{' '}
              {ENROLLMENT_STATUS_LABELS[year.fields.status]}
              {year.fields.progression?.status === 'REVIEW_REQUIRED' && (
                <Can permission='school-data:write'>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => setViewing(year)}
                  >
                    Review decision
                  </Button>
                </Can>
              )}
            </span>
          ),
        })) ?? []),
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

  const optionsReady =
    !studentsQuery.isPending &&
    !programmesQuery.isPending &&
    !academicYearsQuery.isPending &&
    !classesQuery.isPending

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
        <ModuleTabs value='/people/enrollments' tabs={ENROLLMENT_TABS} />
        <PageHeading
          permission='school-data:write'
          title='Enrollments'
          description='Which student sits in which class, in which academic year, at which level.'
        >
          <Button
            onClick={() =>
              void navigateToBulk({ to: '/people/enrollments/new' })
            }
            disabled={!optionsReady}
          >
            <Plus />
            Enroll students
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
                      columnId: FILTER_IDS.programme,
                      title: 'Programme',
                      options: programmeFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.academicYear,
                      title: 'Academic year',
                      options: academicYearFilterOptions,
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
        enrollment={null}
        reEnrollment={!!reEnrolling}
        initialValues={
          reEnrolling
            ? {
                studentId: reEnrolling.fields.student.id,
                programmeId: reEnrolling.fields.programme.id,
                schoolClassId: reEnrolling.fields.schoolClassId,
                studyYear: reEnrolling.fields.studyYear,
                academicYearId: 0,
                enrollmentDate: toIsoDate(new Date()),
                status: 'ENROLLED',
                previousEnrollmentId: reEnrolling.id,
              }
            : undefined
        }
        students={studentsQuery.data ?? []}
        programmes={programmesQuery.data ?? []}
        academicYears={academicYearsQuery.data ?? []}
        classes={classesQuery.data ?? []}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setReEnrolling(null)
        }}
        onSubmit={(input) => saveMutation.mutateAsync({ id: null, input })}
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Enrollment details'
        description='Full enrollment and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      >
        {viewing && (
          <Can permission='school-data:write'>
            <EnrollmentActions
              enrollment={viewing}
              classes={classesQuery.data ?? []}
              onReEnroll={() => {
                setReEnrolling(viewing)
                setFormOpen(true)
              }}
              onCompleted={() => setViewing(null)}
            />
          </Can>
        )}
      </RecordDetailsDialog>
    </>
  )
}
