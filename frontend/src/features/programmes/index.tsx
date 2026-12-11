import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import {
  createProgramme,
  deleteProgramme,
  listProgrammes,
  updateProgramme,
  type Programme,
  type ProgrammeInput,
} from '@/api/programmes'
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
import { programmeColumns } from './columns'
import { ProgrammeFormDialog } from './programme-form-dialog'
import {
  PROGRAMME_DEFAULT_PAGE_SIZE,
  PROGRAMME_DEFAULT_SORT,
  PROGRAMME_SORT_FIELDS,
  type ProgrammeSearch,
} from './search'

type Props = {
  search: ProgrammeSearch
  onSearchChange: (next: Partial<ProgrammeSearch>) => void
}

export function ProgrammesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Programme | null>(null)
  const [viewing, setViewing] = useState<Programme | null>(null)
  const [deleting, setDeleting] = useState<Programme | null>(null)

  const programmesQuery = useQuery({
    queryKey: queryKeys.programmes(search),
    queryFn: () => listProgrammes(search),
  })

  const saveMutation = useSaveMutation<ProgrammeInput>({
    resourceKey: ['programmes'],
    create: createProgramme,
    update: updateProgramme,
    createdMessage: 'Programme created',
    updatedMessage: 'Programme updated',
  })
  const deleteMutation = useDeleteMutation<Programme>({
    resourceKey: ['programmes'],
    remove: deleteProgramme,
    successMessage: 'Programme deleted',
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
      onSearchChange(next as Partial<ProgrammeSearch>)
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
        defaultPageSize: PROGRAMME_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: PROGRAMME_SORT_FIELDS,
    fallbackSort: PROGRAMME_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      programmeColumns({
        onView: setViewing,
        onEdit: (programme) => {
          setEditing(programme)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = programmesQuery.data
  const programmes = page?.content ?? []

  const table = useReactTable({
    data: programmes,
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
        { label: 'Code', value: viewing.fields.code },
        { label: 'Name', value: viewing.fields.name },
        {
          label: 'Duration',
          value: `${viewing.fields.durationYears} year${
            viewing.fields.durationYears === 1 ? '' : 's'
          }`,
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
          permission='catalogue:write'
          title='Programmes'
          description='Manage the study programmes that classes and academic years hang off.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add programme
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {programmesQuery.isError ? (
              <ListError
                title='Programmes could not be loaded.'
                message={normalizeApiError(programmesQuery.error).message}
                onRetry={() => void programmesQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                {/* `/api/programmes` has no filters, so the toolbar only carries column visibility. */}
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
                            <ListEmpty message='No programmes yet. Add the first one to get started.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} programme
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <ProgrammeFormDialog
        open={formOpen}
        programme={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Programme details'
        description='Full programme and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete programme?'
        description={
          <>
            This will remove {deleting?.fields.name} from active programme
            records. Classes that reference it keep working, but the programme
            disappears from every option list.
          </>
        }
        confirmLabel='Delete programme'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
