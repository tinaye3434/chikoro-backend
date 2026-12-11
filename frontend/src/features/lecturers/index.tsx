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
  createLecturer,
  deleteLecturer,
  listLecturers,
  updateLecturer,
  type Lecturer,
  type LecturerInput,
} from '@/api/lecturers'
import { listSchoolOptions, listUserOptions } from '@/api/lookups'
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
import { lecturerColumns } from './columns'
import { LecturerFormDialog } from './lecturer-form-dialog'
import {
  LECTURER_DEFAULT_PAGE_SIZE,
  LECTURER_DEFAULT_SORT,
  LECTURER_SORT_FIELDS,
  type LecturerSearch,
} from './search'

type Props = {
  search: LecturerSearch
  onSearchChange: (next: Partial<LecturerSearch>) => void
}

/** `gender` is a single character on the wire; the dialog shows full words. */
const GENDER_LABELS: Record<string, string> = {
  M: 'Male',
  F: 'Female',
}

export function LecturersPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Lecturer | null>(null)
  const [viewing, setViewing] = useState<Lecturer | null>(null)
  const [deleting, setDeleting] = useState<Lecturer | null>(null)

  const lecturersQuery = useQuery({
    queryKey: queryKeys.lecturers(search),
    queryFn: () => listLecturers(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const usersQuery = useQuery({
    queryKey: queryKeys.userOptions,
    queryFn: listUserOptions,
  })

  const saveMutation = useSaveMutation<LecturerInput>({
    resourceKey: ['lecturers'],
    create: createLecturer,
    update: updateLecturer,
    createdMessage: 'Lecturer created',
    updatedMessage: 'Lecturer updated',
  })
  const deleteMutation = useDeleteMutation<Lecturer>({
    resourceKey: ['lecturers'],
    remove: deleteLecturer,
    successMessage: 'Lecturer deleted',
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
      onSearchChange(next as Partial<LecturerSearch>)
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
        defaultPageSize: LECTURER_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: LECTURER_SORT_FIELDS,
    fallbackSort: LECTURER_DEFAULT_SORT,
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
      lecturerColumns({
        onView: setViewing,
        onEdit: (lecturer) => {
          setEditing(lecturer)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = lecturersQuery.data
  const lecturers = page?.content ?? []

  const table = useReactTable({
    data: lecturers,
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
        {
          label: 'Name',
          value: `${viewing.fields.firstName} ${viewing.fields.lastName}`,
        },
        {
          label: 'Gender',
          value: viewing.fields.gender
            ? (GENDER_LABELS[viewing.fields.gender] ?? viewing.fields.gender)
            : '—',
        },
        { label: 'Email', value: viewing.fields.email },
        { label: 'Phone', value: viewing.fields.phoneNumber || '—' },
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
          Academic administration
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='school-data:write'
          title='Lecturers'
          description='Manage lecturer profiles and the user accounts they sign in with.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={schoolsQuery.isPending || usersQuery.isPending}
          >
            <Plus />
            Add lecturer
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {lecturersQuery.isError ? (
              <ListError
                title='Lecturers could not be loaded.'
                message={normalizeApiError(lecturersQuery.error).message}
                onRetry={() => void lecturersQuery.refetch()}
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
                            <ListEmpty message='No lecturers match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} lecturer
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <LecturerFormDialog
        open={formOpen}
        lecturer={editing}
        users={usersQuery.data ?? []}
        schools={schoolsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Lecturer details'
        description='Full lecturer and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete lecturer?'
        description={
          <>
            This will remove {deleting?.fields.firstName}{' '}
            {deleting?.fields.lastName} from active lecturer records. Offerings
            that reference them keep working, but the lecturer disappears from
            every option list.
          </>
        }
        confirmLabel='Delete lecturer'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
