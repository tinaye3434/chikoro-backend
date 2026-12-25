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
  createClassCourse,
  deleteClassCourse,
  listClassCourses,
  updateClassCourse,
  type ClassCourse,
  type ClassCourseInput,
} from '@/api/class-courses'
import { normalizeApiError } from '@/api/client'
import {
  listCourseOptions,
  listSchoolClassOptions,
  listStaffOptions,
  listTermOptions,
} from '@/api/lookups'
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
import { COURSE_TABS } from '@/features/courses/tabs'
import { ClassCourseFormDialog } from './class-course-form-dialog'
import { classCourseColumns } from './columns'
import {
  CLASS_COURSE_DEFAULT_PAGE_SIZE,
  CLASS_COURSE_DEFAULT_SORT,
  CLASS_COURSE_SORT_FIELDS,
  type ClassCourseSearch,
} from './search'

type Props = {
  search: ClassCourseSearch
  onSearchChange: (next: Partial<ClassCourseSearch>) => void
}

/**
 * The faceted filters are keyed on the **column ids**, which are the backend
 * sort keys here, so the map is explicit.
 */
const FILTER_IDS = {
  schoolClass: 'schoolClass.name',
  term: 'term',
  course: 'course.name',
  lecturer: 'lecturer.lastName',
} as const

export function ClassCoursesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ClassCourse | null>(null)
  const [viewing, setViewing] = useState<ClassCourse | null>(null)
  const [deleting, setDeleting] = useState<ClassCourse | null>(null)

  const offeringsQuery = useQuery({
    queryKey: queryKeys.classCourses(search),
    queryFn: () => listClassCourses(search),
  })
  const schoolClassesQuery = useQuery({
    queryKey: queryKeys.schoolClassOptions,
    queryFn: listSchoolClassOptions,
  })
  const coursesQuery = useQuery({
    queryKey: queryKeys.courseOptions,
    queryFn: listCourseOptions,
  })
  const lecturersQuery = useQuery({
    queryKey: queryKeys.staffOptions,
    queryFn: listStaffOptions,
  })
  const termsQuery = useQuery({
    queryKey: queryKeys.termOptions,
    queryFn: listTermOptions,
  })

  const saveMutation = useSaveMutation<ClassCourseInput>({
    resourceKey: ['class-courses'],
    create: createClassCourse,
    update: updateClassCourse,
    createdMessage: 'Offering created',
    updatedMessage: 'Offering updated',
  })
  const deleteMutation = useDeleteMutation<ClassCourse>({
    resourceKey: ['class-courses'],
    remove: deleteClassCourse,
    successMessage: 'Offering deleted',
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
      onSearchChange(next as Partial<ClassCourseSearch>)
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
        defaultPageSize: CLASS_COURSE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: CLASS_COURSE_SORT_FIELDS,
    fallbackSort: CLASS_COURSE_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.schoolClassId)
      filters.push({
        id: FILTER_IDS.schoolClass,
        value: [String(search.schoolClassId)],
      })
    if (search.termId)
      filters.push({ id: FILTER_IDS.term, value: [String(search.termId)] })
    if (search.courseId)
      filters.push({ id: FILTER_IDS.course, value: [String(search.courseId)] })
    if (search.lecturerId)
      filters.push({
        id: FILTER_IDS.lecturer,
        value: [String(search.lecturerId)],
      })
    return filters
  }, [search.schoolClassId, search.termId, search.courseId, search.lecturerId])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const readId = (id: string) => {
      const selected = next.find((filter) => filter.id === id)?.value
      return Array.isArray(selected) && selected.length
        ? Number(selected[0])
        : undefined
    }
    const schoolClassId = readId(FILTER_IDS.schoolClass)
    const termId = readId(FILTER_IDS.term)
    const courseId = readId(FILTER_IDS.course)
    const lecturerId = readId(FILTER_IDS.lecturer)
    onSearchChange({
      schoolClassId: Number.isInteger(schoolClassId)
        ? schoolClassId
        : undefined,
      termId: Number.isInteger(termId) ? termId : undefined,
      courseId: Number.isInteger(courseId) ? courseId : undefined,
      lecturerId: Number.isInteger(lecturerId) ? lecturerId : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      classCourseColumns({
        onView: setViewing,
        onEdit: (offering) => {
          setEditing(offering)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = offeringsQuery.data
  const offerings = page?.content ?? []

  const table = useReactTable({
    data: offerings,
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

  const classFilterOptions = (schoolClassesQuery.data ?? []).map(
    (schoolClass) => ({
      label: schoolClass.label,
      value: String(schoolClass.id),
    })
  )
  const courseFilterOptions = (coursesQuery.data ?? []).map((course) => ({
    label: course.label,
    value: String(course.id),
  }))
  const lecturerFilterOptions = (lecturersQuery.data ?? []).map((lecturer) => ({
    label: lecturer.label,
    value: String(lecturer.id),
  }))
  const termFilterOptions = (termsQuery.data ?? []).map((term) => ({
    label: term.label,
    value: String(term.id),
  }))

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Course', value: viewing.fields.course.label },
        { label: 'Lecturer', value: viewing.fields.lecturer.label },
        { label: 'Class', value: viewing.fields.schoolClass.label },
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
    !schoolClassesQuery.isPending &&
    !coursesQuery.isPending &&
    !lecturersQuery.isPending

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
          title='Course offerings'
          description='Which course is taught to which class, by which lecturer.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={!optionsReady}
          >
            <Plus />
            Add offering
          </Button>
        </PageHeading>

        <ModuleTabs value='/academics/courses/offerings' tabs={COURSE_TABS} />

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {offeringsQuery.isError ? (
              <ListError
                title='Offerings could not be loaded.'
                message={normalizeApiError(offeringsQuery.error).message}
                onRetry={() => void offeringsQuery.refetch()}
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
                      columnId: FILTER_IDS.schoolClass,
                      title: 'Class',
                      options: classFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.term,
                      title: 'Term',
                      options: termFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.course,
                      title: 'Course',
                      options: courseFilterOptions,
                    },
                    {
                      columnId: FILTER_IDS.lecturer,
                      title: 'Lecturer',
                      options: lecturerFilterOptions,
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
                            <ListEmpty message='No offerings match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} offering
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <ClassCourseFormDialog
        open={formOpen}
        offering={editing}
        classes={schoolClassesQuery.data ?? []}
        courses={coursesQuery.data ?? []}
        lecturers={lecturersQuery.data ?? []}
        terms={termsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Offering details'
        description='Full teaching assignment and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete offering?'
        description={
          <>
            This removes {deleting?.fields.course.label} from{' '}
            {deleting?.fields.schoolClass.label}. Attendance sessions and
            results that reference it keep working, but the offering disappears
            from every option list.
          </>
        }
        confirmLabel='Delete offering'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
