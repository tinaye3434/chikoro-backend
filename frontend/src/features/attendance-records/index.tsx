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
  createAttendanceRecord,
  deleteAttendanceRecord,
  listAttendanceRecords,
  updateAttendanceRecord,
  type AttendanceRecord,
  type AttendanceRecordInput,
} from '@/api/attendance-records'
import { normalizeApiError } from '@/api/client'
import { listAttendanceSessionOptions, listStudentOptions } from '@/api/lookups'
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
import { ATTENDANCE_TABS } from '@/features/attendance/tabs'
import { AttendanceRecordFormDialog } from './attendance-record-form-dialog'
import { attendanceRecordColumns } from './columns'
import { presentLabel } from './schema'
import {
  ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE,
  ATTENDANCE_RECORD_DEFAULT_SORT,
  ATTENDANCE_RECORD_SORT_FIELDS,
  type AttendanceRecordSearch,
} from './search'

type Props = {
  search: AttendanceRecordSearch
  onSearchChange: (next: Partial<AttendanceRecordSearch>) => void
}

/**
 * The facets are keyed on **column ids**, so this map is the single place that
 * ties the URL param to the column the toolbar filters on.
 */
const FILTER_IDS = {
  session: 'attendanceSessionId',
  student: 'student',
  status: 'status',
} as const

export function AttendanceRecordsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AttendanceRecord | null>(null)
  const [viewing, setViewing] = useState<AttendanceRecord | null>(null)
  const [deleting, setDeleting] = useState<AttendanceRecord | null>(null)

  const recordsQuery = useQuery({
    queryKey: queryKeys.attendanceRecords(search),
    queryFn: () => listAttendanceRecords(search),
  })
  const sessionsQuery = useQuery({
    queryKey: queryKeys.attendanceSessionOptions,
    queryFn: listAttendanceSessionOptions,
  })
  const studentsQuery = useQuery({
    queryKey: queryKeys.studentOptions,
    queryFn: listStudentOptions,
  })

  const saveMutation = useSaveMutation<AttendanceRecordInput>({
    resourceKey: ['attendance-records'],
    create: createAttendanceRecord,
    update: updateAttendanceRecord,
    createdMessage: 'Record created',
    updatedMessage: 'Record updated',
  })
  const deleteMutation = useDeleteMutation<AttendanceRecord>({
    resourceKey: ['attendance-records'],
    remove: deleteAttendanceRecord,
    successMessage: 'Record deleted',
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
      onSearchChange(next as Partial<AttendanceRecordSearch>)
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
        defaultPageSize: ATTENDANCE_RECORD_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ATTENDANCE_RECORD_SORT_FIELDS,
    fallbackSort: ATTENDANCE_RECORD_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })
  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.attendanceSessionId)
      filters.push({
        id: FILTER_IDS.session,
        value: [String(search.attendanceSessionId)],
      })
    if (search.studentId)
      filters.push({
        id: FILTER_IDS.student,
        value: [String(search.studentId)],
      })
    if (search.status !== undefined)
      filters.push({ id: FILTER_IDS.status, value: [String(search.status)] })
    return filters
  }, [search.attendanceSessionId, search.studentId, search.status])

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
      if (value === 'true') return true
      if (value === 'false') return false
      return undefined
    }
    const attendanceSessionId = readId(FILTER_IDS.session)
    const studentId = readId(FILTER_IDS.student)
    onSearchChange({
      attendanceSessionId: Number.isInteger(attendanceSessionId)
        ? attendanceSessionId
        : undefined,
      studentId: Number.isInteger(studentId) ? studentId : undefined,
      status: readStatus(),
      page: 0,
    })
  }

  // A record carries only the session id, so the option labels name it.
  const sessionLabels = useMemo(
    () =>
      new Map(
        (sessionsQuery.data ?? []).map((session) => [session.id, session.label])
      ),
    [sessionsQuery.data]
  )

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      attendanceRecordColumns(
        {
          onView: setViewing,
          onEdit: (record) => {
            setEditing(record)
            setFormOpen(true)
          },
          onDelete: setDeleting,
        },
        sessionLabels
      ),
    [sessionLabels]
  )

  const page = recordsQuery.data
  const records = page?.content ?? []

  const table = useReactTable({
    data: records,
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

  const sessionFilterOptions = (sessionsQuery.data ?? []).map((session) => ({
    label: session.label,
    value: String(session.id),
  }))
  const studentFilterOptions = (studentsQuery.data ?? []).map((student) => ({
    label: student.label,
    value: String(student.id),
  }))
  const statusFilterOptions = [
    { label: presentLabel(true), value: 'true' },
    { label: presentLabel(false), value: 'false' },
  ]

  const detailRows: DetailRow[] = viewing
    ? [
        {
          label: 'Attendance',
          value: presentLabel(viewing.fields.present),
        },
        { label: 'Student number', value: viewing.fields.student.label },
        {
          label: 'Session',
          value:
            sessionLabels.get(viewing.fields.attendanceSessionId) ??
            `Session #${viewing.fields.attendanceSessionId}`,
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

  const optionsReady = !sessionsQuery.isPending && !studentsQuery.isPending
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
          permission='attendance-records:write'
          title='Attendance records'
          description='Who was present in which session — one row per student and session.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add record
          </Button>
        </PageHeading>

        <ModuleTabs value='/people/attendance/records' tabs={ATTENDANCE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {recordsQuery.isError ? (
              <ListError
                title='Records could not be loaded.'
                message={normalizeApiError(recordsQuery.error).message}
                onRetry={() => void recordsQuery.refetch()}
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
                      columnId: FILTER_IDS.session,
                      title: 'Session',
                      options: sessionFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.student,
                      title: 'Student',
                      options: studentFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.status,
                      title: 'Attendance',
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
                            <ListEmpty message='No records match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} record
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>
      <AttendanceRecordFormDialog
        open={formOpen}
        record={editing}
        sessions={sessionsQuery.data ?? []}
        students={studentsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Record details'
        description='Full attendance and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete record?'
        description={
          <>
            This removes the attendance of {deleting?.fields.student.label} in
            that session. The student can be marked again afterwards.
          </>
        }
        confirmLabel='Delete record'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
