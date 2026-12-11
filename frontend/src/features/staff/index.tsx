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
  STAFF_TYPES,
  STAFF_TYPE_LABELS,
  createStaff,
  deleteStaff,
  listStaff,
  updateStaff,
  type Staff,
  type StaffInput,
} from '@/api/staff'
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
import { staffColumns } from './columns'
import {
  STAFF_DEFAULT_PAGE_SIZE,
  STAFF_DEFAULT_SORT,
  STAFF_SORT_FIELDS,
  parseStaffType,
  type StaffSearch,
} from './search'
import { StaffFormDialog } from './staff-form-dialog'

type Props = {
  search: StaffSearch
  onSearchChange: (next: Partial<StaffSearch>) => void
}

/** `gender` is a single character on the wire; the dialog shows full words. */
const GENDER_LABELS: Record<string, string> = {
  M: 'Male',
  F: 'Female',
}

/** The `type` facet: the four extra staff types are one list, read from `src/api/staff.ts`. */
const STAFF_TYPE_OPTIONS = STAFF_TYPES.map((type) => ({
  label: STAFF_TYPE_LABELS[type],
  value: type,
}))

export function StaffPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Staff | null>(null)
  const [viewing, setViewing] = useState<Staff | null>(null)
  const [deleting, setDeleting] = useState<Staff | null>(null)

  const staffQuery = useQuery({
    queryKey: queryKeys.staff(search),
    queryFn: () => listStaff(search),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })
  const usersQuery = useQuery({
    queryKey: queryKeys.userOptions,
    queryFn: listUserOptions,
  })

  const saveMutation = useSaveMutation<StaffInput>({
    resourceKey: ['staff'],
    create: createStaff,
    update: updateStaff,
    createdMessage: 'Staff member created',
    updatedMessage: 'Staff member updated',
  })
  const deleteMutation = useDeleteMutation<Staff>({
    resourceKey: ['staff'],
    remove: deleteStaff,
    successMessage: 'Staff member deleted',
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
      onSearchChange(next as Partial<StaffSearch>)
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
        defaultPageSize: STAFF_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: STAFF_SORT_FIELDS,
    fallbackSort: STAFF_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // The URL is the only filter state: back/forward and deep links stay honest.
  const columnFilters = useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = []
    if (search.schoolId)
      filters.push({ id: 'school', value: [String(search.schoolId)] })
    if (search.staffType)
      filters.push({ id: 'type', value: [search.staffType] })
    return filters
  }, [search.schoolId, search.staffType])

  const onColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    const next =
      typeof updater === 'function' ? updater(columnFilters) : updater
    const selectedSchool = next.find((filter) => filter.id === 'school')?.value
    const selectedType = next.find((filter) => filter.id === 'type')?.value
    const schoolId =
      Array.isArray(selectedSchool) && selectedSchool.length
        ? Number(selectedSchool[0])
        : undefined
    onSearchChange({
      schoolId: Number.isInteger(schoolId) ? schoolId : undefined,
      staffType:
        Array.isArray(selectedType) && selectedType.length
          ? parseStaffType(selectedType[0])
          : undefined,
      page: 0,
    })
  }

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      staffColumns({
        onView: setViewing,
        onEdit: (staff) => {
          setEditing(staff)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = staffQuery.data
  const staff = page?.content ?? []

  const table = useReactTable({
    data: staff,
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
        { label: 'Type', value: STAFF_TYPE_LABELS[viewing.fields.type] },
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
          People
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='school-data:write'
          title='Staff'
          description='Manage lecturers, the school office and the rest of the campus staff - and the user accounts they sign in with.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={schoolsQuery.isPending || usersQuery.isPending}
          >
            <Plus />
            Add staff member
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {staffQuery.isError ? (
              <ListError
                title='Staff could not be loaded.'
                message={normalizeApiError(staffQuery.error).message}
                onRetry={() => void staffQuery.refetch()}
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
                      columnId: 'type',
                      title: 'Type',
                      options: STAFF_TYPE_OPTIONS,
                    },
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
                            <ListEmpty message='No staff match the selected filters.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} staff member
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <StaffFormDialog
        open={formOpen}
        staff={editing}
        users={usersQuery.data ?? []}
        schools={schoolsQuery.data ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Staff details'
        description='Full staff and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete staff member?'
        description={
          <>
            This will remove {deleting?.fields.firstName}{' '}
            {deleting?.fields.lastName} from active staff records. Class courses
            that reference them keep working, but the person disappears from
            every option list.
          </>
        }
        confirmLabel='Delete staff member'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
