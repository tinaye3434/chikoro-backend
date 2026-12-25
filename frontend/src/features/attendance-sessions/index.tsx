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
  createAttendanceSession,
  deleteAttendanceSession,
  getAttendanceSession,
  listAttendanceSessions,
  updateAttendanceSession,
  type AttendanceSession,
  type AttendanceSessionInput,
} from '@/api/attendance-sessions'
import { normalizeApiError } from '@/api/client'
import { listClassCourseOptions, listTermOptions } from '@/api/lookups'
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
import { ATTENDANCE_TABS } from '@/features/attendance/tabs'
import { useCan } from '@/features/auth/queries'
import { AttendanceSessionFormDialog } from './attendance-session-form-dialog'
import { attendanceSessionColumns } from './columns'
import { AttendanceRosterDialog } from './roster-dialog'
import {
  ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE,
  ATTENDANCE_SESSION_DEFAULT_SORT,
  ATTENDANCE_SESSION_SORT_FIELDS,
  type AttendanceSessionSearch,
} from './search'

type Props = {
  search: AttendanceSessionSearch
  onSearchChange: (next: Partial<AttendanceSessionSearch>) => void
}

/**
 * The facets are keyed on **column ids**, so this map is the single place that
 * ties the URL param to the column the toolbar filters on.
 */
const FILTER_IDS = {
  term: 'term',
  classCourse: 'classCourse',
} as const

export function AttendanceSessionsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AttendanceSession | null>(null)
  const [viewing, setViewing] = useState<AttendanceSession | null>(null)
  const [roster, setRoster] = useState<AttendanceSession | null>(null)
  const [deleting, setDeleting] = useState<AttendanceSession | null>(null)
  const canMarkRoster = useCan('attendance-records:write')
  const rosterSessionQuery = useQuery({
    queryKey: ['attendance-sessions', search.rosterSessionId],
    queryFn: () => getAttendanceSession(search.rosterSessionId!),
    enabled: !!search.rosterSessionId && canMarkRoster,
  })

  useEffect(() => {
    if (!search.rosterSessionId) return
    if (!canMarkRoster || rosterSessionQuery.isError) {
      onSearchChange({ rosterSessionId: undefined })
      return
    }
    if (rosterSessionQuery.data) setRoster(rosterSessionQuery.data)
  }, [
    canMarkRoster,
    onSearchChange,
    rosterSessionQuery.data,
    rosterSessionQuery.isError,
    search.rosterSessionId,
  ])

  const sessionsQuery = useQuery({
    queryKey: queryKeys.attendanceSessions(search),
    queryFn: () =>
      listAttendanceSessions({
        page: search.page,
        size: search.size,
        sort: search.sort,
        termId: search.termId,
        classCourseId: search.classCourseId,
      }),
  })
  const termsQuery = useQuery({
    queryKey: queryKeys.termOptions,
    queryFn: listTermOptions,
  })
  const classCoursesQuery = useQuery({
    queryKey: queryKeys.classCourseOptions,
    queryFn: listClassCourseOptions,
  })

  const saveMutation = useSaveMutation<AttendanceSessionInput>({
    resourceKey: ['attendance-sessions'],
    create: createAttendanceSession,
    update: updateAttendanceSession,
    createdMessage: 'Session created',
    updatedMessage: 'Session updated',
  })
  const deleteMutation = useDeleteMutation<AttendanceSession>({
    resourceKey: ['attendance-sessions'],
    remove: deleteAttendanceSession,
    successMessage: 'Session deleted',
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
      onSearchChange(next as Partial<AttendanceSessionSearch>)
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
        defaultPageSize: ATTENDANCE_SESSION_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ATTENDANCE_SESSION_SORT_FIELDS,
    fallbackSort: ATTENDANCE_SESSION_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })
  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.termId)
      filters.push({ id: FILTER_IDS.term, value: [String(search.termId)] })
    if (search.classCourseId)
      filters.push({
        id: FILTER_IDS.classCourse,
        value: [String(search.classCourseId)],
      })
    return filters
  }, [search.termId, search.classCourseId])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const readId = (id: string) => {
      const selected = next.find((filter) => filter.id === id)?.value
      return Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    }
    const termId = readId(FILTER_IDS.term)
    const classCourseId = readId(FILTER_IDS.classCourse)
    onSearchChange({
      termId: Number.isInteger(termId) ? termId : undefined,
      classCourseId: Number.isInteger(classCourseId)
        ? classCourseId
        : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      attendanceSessionColumns({
        onView: setViewing,
        onRoster: setRoster,
        onEdit: (session) => {
          setEditing(session)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = sessionsQuery.data
  const sessions = page?.content ?? []

  const table = useReactTable({
    data: sessions,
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

  const termFilterOptions = (termsQuery.data ?? []).map((term) => ({
    label: term.label,
    value: String(term.id),
  }))
  const classCourseFilterOptions = (classCoursesQuery.data ?? []).map(
    (offering) => ({ label: offering.label, value: String(offering.id) })
  )

  const detailRows: DetailRow[] = viewing
    ? [
        {
          label: 'Date',
          value: formatIsoDate(viewing.fields.sessionDate),
        },
        { label: 'Course', value: viewing.fields.classCourse.label },
        { label: 'Term', value: viewing.fields.term.label },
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

  const optionsReady = !termsQuery.isPending && !classCoursesQuery.isPending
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
          permission='attendance-sessions:write'
          title='Attendance sessions'
          description='Every date a class course was taught, ready to be marked.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add session
          </Button>
        </PageHeading>

        <ModuleTabs value='/people/attendance' tabs={ATTENDANCE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {sessionsQuery.isError ? (
              <ListError
                title='Sessions could not be loaded.'
                message={normalizeApiError(sessionsQuery.error).message}
                onRetry={() => void sessionsQuery.refetch()}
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
                      columnId: FILTER_IDS.term,
                      title: 'Term',
                      options: termFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.classCourse,
                      title: 'Offering',
                      options: classCourseFilterOptions,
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
                            <ListEmpty message='No sessions match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} session
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>
      <AttendanceSessionFormDialog
        open={formOpen}
        session={editing}
        classCourses={classCoursesQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <AttendanceRosterDialog
        open={!!roster}
        session={roster}
        onOpenChange={(open) => {
          if (!open) {
            setRoster(null)
            if (search.rosterSessionId)
              onSearchChange({ rosterSessionId: undefined })
          }
        }}
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Session details'
        description='Full session and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete session?'
        description={
          <>
            This removes the session of {deleting?.fields.classCourse.label} on{' '}
            {deleting ? formatIsoDate(deleting.fields.sessionDate) : ''}. The
            attendance already marked keeps its rows, but they can no longer be
            reached from the records tab.
          </>
        }
        confirmLabel='Delete session'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
