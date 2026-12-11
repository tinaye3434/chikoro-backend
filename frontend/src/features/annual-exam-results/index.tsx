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
  createAnnualExamResult,
  deleteAnnualExamResult,
  listAnnualExamResults,
  updateAnnualExamResult,
  type AnnualExamResult,
  type AnnualExamResultInput,
} from '@/api/annual-exam-results'
import { normalizeApiError } from '@/api/client'
import { listClassCourseOptions, listStudentOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import { RESULT_STATUSES } from '@/api/result-status'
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
import { RESULT_STATUS_LABELS, formatMark } from '@/features/results/schema'
import { RESULT_TABS } from '@/features/results/tabs'
import { AnnualExamResultFormDialog } from './annual-exam-result-form-dialog'
import { annualExamResultColumns } from './columns'
import {
  ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE,
  ANNUAL_EXAM_RESULT_DEFAULT_SORT,
  ANNUAL_EXAM_RESULT_SORT_FIELDS,
  type AnnualExamResultSearch,
} from './search'

type Props = {
  search: AnnualExamResultSearch
  onSearchChange: (next: Partial<AnnualExamResultSearch>) => void
}

/**
 * The facets are keyed on **column ids**, so this map is the single place that
 * ties a URL param to the column the toolbar filters on.
 */
const FILTER_IDS = {
  student: 'student',
  classCourse: 'classCourse',
  status: 'status',
} as const

export function AnnualExamResultsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<AnnualExamResult | null>(null)
  const [viewing, setViewing] = useState<AnnualExamResult | null>(null)
  const [deleting, setDeleting] = useState<AnnualExamResult | null>(null)

  const resultsQuery = useQuery({
    queryKey: queryKeys.annualExamResults(search),
    queryFn: () => listAnnualExamResults(search),
  })
  const studentsQuery = useQuery({
    queryKey: queryKeys.studentOptions,
    queryFn: listStudentOptions,
  })
  const classCoursesQuery = useQuery({
    queryKey: queryKeys.classCourseOptions,
    queryFn: listClassCourseOptions,
  })

  const saveMutation = useSaveMutation<AnnualExamResultInput>({
    resourceKey: ['annual-exam-results'],
    create: createAnnualExamResult,
    update: updateAnnualExamResult,
    createdMessage: 'Result created',
    updatedMessage: 'Result updated',
  })
  const deleteMutation = useDeleteMutation<AnnualExamResult>({
    resourceKey: ['annual-exam-results'],
    remove: deleteAnnualExamResult,
    successMessage: 'Result deleted',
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
      onSearchChange(next as Partial<AnnualExamResultSearch>)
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
        defaultPageSize: ANNUAL_EXAM_RESULT_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ANNUAL_EXAM_RESULT_SORT_FIELDS,
    fallbackSort: ANNUAL_EXAM_RESULT_DEFAULT_SORT,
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
    if (search.classCourseId)
      filters.push({
        id: FILTER_IDS.classCourse,
        value: [String(search.classCourseId)],
      })
    if (search.status)
      filters.push({ id: FILTER_IDS.status, value: [search.status] })
    return filters
  }, [search.classCourseId, search.status, search.studentId])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const readValue = (id: string) => {
      const selected = next.find((filter) => filter.id === id)?.value
      return Array.isArray(selected) && selected.length
        ? String(selected[0])
        : undefined
    }
    const readId = (id: string) => {
      const value = Number(readValue(id))
      return Number.isInteger(value) && value > 0 ? value : undefined
    }
    const rawStatus = readValue(FILTER_IDS.status)
    onSearchChange({
      studentId: readId(FILTER_IDS.student),
      classCourseId: readId(FILTER_IDS.classCourse),
      // Only an enum name may reach the URL; anything else clears the facet.
      status: RESULT_STATUSES.find((value) => value === rawStatus),
      page: 0,
    })
  }

  // A row carries the bare `classCourseId`, so this map is the only way to name
  // the offering in a cell.
  const classCourseLabels = useMemo(
    () =>
      new Map(
        (classCoursesQuery.data ?? []).map((offering) => [
          offering.id,
          offering.label,
        ])
      ),
    [classCoursesQuery.data]
  )

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      annualExamResultColumns(
        {
          onView: setViewing,
          onEdit: (result) => {
            setEditing(result)
            setFormOpen(true)
          },
          onDelete: setDeleting,
        },
        classCourseLabels
      ),
    [classCourseLabels]
  )

  const page = resultsQuery.data
  const results = page?.content ?? []

  const table = useReactTable({
    data: results,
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
  const classCourseFilterOptions = (classCoursesQuery.data ?? []).map(
    (offering) => ({ label: offering.label, value: String(offering.id) })
  )
  const statusFilterOptions = RESULT_STATUSES.map((status) => ({
    label: RESULT_STATUS_LABELS[status],
    value: status,
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Student number', value: viewing.fields.student.label },
        {
          label: 'Offering',
          value:
            classCourseLabels.get(viewing.fields.classCourseId) ??
            `Offering #${viewing.fields.classCourseId}`,
        },
        { label: 'Mark', value: formatMark(viewing.fields.mark) },
        { label: 'Out of', value: formatMark(viewing.fields.maxMark) },
        {
          label: 'Result',
          value: RESULT_STATUS_LABELS[viewing.fields.status],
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

  const optionsReady = !studentsQuery.isPending && !classCoursesQuery.isPending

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
          permission='results:write'
          title='Annual exam results'
          description='The exam mark each student carries out of a course for the whole academic year.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add result
          </Button>
        </PageHeading>

        <ModuleTabs value='/people/results/annual-exams' tabs={RESULT_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {resultsQuery.isError ? (
              <ListError
                title='Results could not be loaded.'
                message={normalizeApiError(resultsQuery.error).message}
                onRetry={() => void resultsQuery.refetch()}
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
                      columnId: FILTER_IDS.classCourse,
                      title: 'Offering',
                      options: classCourseFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.status,
                      title: 'Result',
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
                            <ListEmpty message='No results match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} result
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>
      <AnnualExamResultFormDialog
        open={formOpen}
        result={editing}
        students={studentsQuery.data ?? []}
        classCourses={classCoursesQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Annual exam result details'
        description='Full mark and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete result?'
        description={
          <>
            This removes the annual exam mark of{' '}
            {deleting?.fields.student.label} for{' '}
            {deleting
              ? (classCourseLabels.get(deleting.fields.classCourseId) ??
                `offering #${deleting.fields.classCourseId}`)
              : ''}
            . The mark can be entered again afterwards.
          </>
        }
        confirmLabel='Delete result'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
