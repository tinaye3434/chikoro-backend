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
  createZone,
  deleteZone,
  listZones,
  updateZone,
  type Zone,
  type ZoneInput,
} from '@/api/zones'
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
import { zoneColumns } from './columns'
import { ZONE_STATUS_LABELS } from './schema'
import {
  ZONE_DEFAULT_PAGE_SIZE,
  ZONE_DEFAULT_SORT,
  ZONE_SORT_FIELDS,
  type ZoneSearch,
} from './search'
import { ZoneFormDialog } from './zone-form-dialog'
import { ZoneSchoolsDialog } from './zone-schools-dialog'

type Props = {
  search: ZoneSearch
  onSearchChange: (next: Partial<ZoneSearch>) => void
}

export function ZonesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Zone | null>(null)
  const [viewing, setViewing] = useState<Zone | null>(null)
  const [assigning, setAssigning] = useState<Zone | null>(null)
  const [deleting, setDeleting] = useState<Zone | null>(null)

  const zonesQuery = useQuery({
    queryKey: queryKeys.zones(search),
    queryFn: () => listZones(search),
  })

  const saveMutation = useSaveMutation<ZoneInput>({
    resourceKey: ['zones'],
    // A school row shows the zone it belongs to, so a zone write refreshes it.
    alsoInvalidate: [['schools']],
    create: createZone,
    update: updateZone,
    createdMessage: 'Zone created',
    updatedMessage: 'Zone updated',
  })
  const deleteMutation = useDeleteMutation<Zone>({
    resourceKey: ['zones'],
    alsoInvalidate: [['schools']],
    remove: deleteZone,
    successMessage: 'Zone deleted',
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
      onSearchChange(next as Partial<ZoneSearch>)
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
        defaultPageSize: ZONE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ZONE_SORT_FIELDS,
    fallbackSort: ZONE_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      zoneColumns({
        onView: setViewing,
        onSchools: setAssigning,
        onEdit: (zone) => {
          setEditing(zone)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = zonesQuery.data
  const zones = page?.content ?? []

  const table = useReactTable({
    data: zones,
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
        { label: 'Status', value: ZONE_STATUS_LABELS[viewing.fields.status] },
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
          permission='zones:write'
          title='Zones'
          description='Manage the zonal offices that supervise the schools.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add zone
          </Button>
        </PageHeading>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {zonesQuery.isError ? (
              <ListError
                title='Zones could not be loaded.'
                message={normalizeApiError(zonesQuery.error).message}
                onRetry={() => void zonesQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                {/* `/api/zones` has no filters, so the toolbar only carries column visibility. */}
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
                            <ListEmpty message='No zones yet. Add the first one to get started.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} zone
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <ZoneFormDialog
        open={formOpen}
        zone={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Zone details'
        description='Full zone and audit information.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <ZoneSchoolsDialog
        open={!!assigning}
        zone={assigning}
        onOpenChange={(open) => !open && setAssigning(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete zone?'
        description={
          <>
            This will remove {deleting?.fields.name} from active zone records.
            Schools that reference it keep working, but the zone disappears from
            every option list.
          </>
        }
        confirmLabel='Delete zone'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
