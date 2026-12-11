import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import {
  createSchool,
  deleteSchool,
  listSchools,
  updateSchool,
  type School,
  type SchoolInput,
} from '@/api/schools'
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
import { schoolColumns } from './columns'
import { SCHOOL_STATUS_LABELS } from './schema'
import { SchoolFormDialog } from './school-form-dialog'
import {
  SCHOOL_DEFAULT_PAGE_SIZE,
  SCHOOL_DEFAULT_SORT,
  SCHOOL_SORT_FIELDS,
  type SchoolSearch,
} from './search'

type Props = {
  search: SchoolSearch
  onSearchChange: (next: Partial<SchoolSearch>) => void
}

export function SchoolsPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<School | null>(null)
  const [viewing, setViewing] = useState<School | null>(null)
  const [deleting, setDeleting] = useState<School | null>(null)

  const schoolsQuery = useQuery({
    queryKey: queryKeys.schools(search),
    queryFn: () => listSchools(search),
  })

  const saveMutation = useSaveMutation<SchoolInput>({
    resourceKey: ['schools'],
    create: createSchool,
    update: updateSchool,
    createdMessage: 'School created',
    updatedMessage: 'School updated',
  })
  const deleteMutation = useDeleteMutation<School>({
    resourceKey: ['schools'],
    remove: deleteSchool,
    successMessage: 'School deleted',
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
      onSearchChange(next as Partial<SchoolSearch>)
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
        defaultPageSize: SCHOOL_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: SCHOOL_SORT_FIELDS,
    fallbackSort: SCHOOL_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      schoolColumns({
        onView: setViewing,
        onEdit: (school) => {
          setEditing(school)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = schoolsQuery.data
  const schools = page?.content ?? []

  const table = useReactTable({
    data: schools,
    columns,
    state: { pagination, sorting },
    pageCount: page?.totalPages ?? 0,
    manualPagination: true,
    manualSorting: true,
    onPaginationChange,
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
  })

  // Deleting the last row of the last page leaves `?page=` dangling.
  const totalPages = page?.totalPages
  useEffect(() => {
    if (totalPages !== undefined) {
      ensurePageInRange(totalPages, { resetTo: 'last' })
    }
  }, [ensurePageInRange, totalPages])

  const detailRows: DetailRow[] = viewing
    ? [
        { label: 'Name', value: viewing.fields.name },
        { label: 'Zone', value: viewing.fields.zone?.label ?? '—' },
        { label: 'Status', value: SCHOOL_STATUS_LABELS[viewing.fields.status] },
        { label: 'Email', value: viewing.fields.email || '—' },
        { label: 'Phone', value: viewing.fields.phoneNumber || '—' },
        { label: 'Address', value: viewing.fields.address || '—' },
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
          permission='schools:write'
          title='Schools'
          description='Manage the schools every other module references.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add school
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {schoolsQuery.isError ? (
              <ListError
                title='Schools could not be loaded.'
                message={normalizeApiError(schoolsQuery.error).message}
                onRetry={() => void schoolsQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                {/* `/api/schools` has no filters, so the toolbar only carries column visibility. */}
                <DataTableToolbar table={table} showSearch={false} />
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
                            <ListEmpty message='No schools yet. Add the first one to get started.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} school
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <SchoolFormDialog
        open={formOpen}
        school={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='School details'
        description='Full school and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete school?'
        description={
          <>
            This will remove {deleting?.fields.name} from active school records.
            Modules that reference it keep working, but the school disappears
            from every option list.
          </>
        }
        confirmLabel='Delete school'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
