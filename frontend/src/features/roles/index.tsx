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
  createRole,
  deleteRole,
  listRoles,
  updateRole,
  type Role,
  type RoleInput,
} from '@/api/roles'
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
import { USERS_AND_ROLES_TABS } from '@/features/users-and-roles/tabs'
import { roleColumns } from './columns'
import { RoleFormDialog } from './role-form-dialog'
import {
  ROLE_DEFAULT_PAGE_SIZE,
  ROLE_DEFAULT_SORT,
  ROLE_SORT_FIELDS,
  type RoleSearch,
} from './search'

type Props = {
  search: RoleSearch
  onSearchChange: (next: Partial<RoleSearch>) => void
}

export function RolesPage({ search, onSearchChange }: Props) {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Role | null>(null)
  const [viewing, setViewing] = useState<Role | null>(null)
  const [deleting, setDeleting] = useState<Role | null>(null)

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles(search),
    queryFn: () => listRoles(search),
  })

  const saveMutation = useSaveMutation<RoleInput>({
    resourceKey: ['roles'],
    create: createRole,
    update: updateRole,
    createdMessage: 'Role created',
    updatedMessage: 'Role updated',
    // A renamed role relabels every user row, and the role picker.
    alsoInvalidate: [['users']],
  })
  const deleteMutation = useDeleteMutation<Role>({
    resourceKey: ['roles'],
    remove: deleteRole,
    successMessage: 'Role deleted',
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
      onSearchChange(next as Partial<RoleSearch>)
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
        defaultPageSize: ROLE_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: ROLE_SORT_FIELDS,
    fallbackSort: ROLE_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      roleColumns({
        onView: setViewing,
        onEdit: (role) => {
          setEditing(role)
          setFormOpen(true)
        },
        onDelete: setDeleting,
      }),
    []
  )

  const page = rolesQuery.data
  const roles = page?.content ?? []

  const table = useReactTable({
    data: roles,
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
          System administration
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='roles:write'
          title='Users & roles'
          description='The canonical roles accounts can be assigned to.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add role
          </Button>
        </PageHeading>

        <div className='mb-4'>
          <ModuleTabs
            value='/system/users-and-roles/roles'
            tabs={USERS_AND_ROLES_TABS}
          />
        </div>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {rolesQuery.isError ? (
              <ListError
                title='Roles could not be loaded.'
                message={normalizeApiError(rolesQuery.error).message}
                onRetry={() => void rolesQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={4} />
            ) : (
              <>
                {/* `/api/roles` has no filters, so the toolbar only carries column visibility. */}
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
                            <ListEmpty message='No roles yet. Add one of the canonical roles.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} role
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <RoleFormDialog
        open={formOpen}
        role={editing}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='Role details'
        description='The role and its audit trail.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete role?'
        description={
          <>
            This will remove {deleting?.fields.name} from active roles. Accounts
            that still point at it keep working, but the role disappears from
            every option list.
          </>
        }
        confirmLabel='Delete role'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
