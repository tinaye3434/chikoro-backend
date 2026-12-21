import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'
import {
  listRoleOptions,
  listSchoolOptions,
  listZoneOptions,
} from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import {
  createUser,
  deleteUser,
  listUsers,
  resetUserPassword,
  updateUser,
  type User,
  type UserInput,
} from '@/api/users'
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
import { useCurrentUser } from '@/features/auth/queries'
import { USERS_AND_ROLES_TABS } from '@/features/users-and-roles/tabs'
import { userColumns } from './columns'
import { ResetPasswordDialog } from './reset-password-dialog'
import {
  USER_DEFAULT_PAGE_SIZE,
  USER_DEFAULT_SORT,
  USER_SORT_FIELDS,
  type UserSearch,
} from './search'
import { UserFormDialog } from './user-form-dialog'

type Props = {
  search: UserSearch
  onSearchChange: (next: Partial<UserSearch>) => void
}

export function UsersPage({ search, onSearchChange }: Props) {
  const queryClient = useQueryClient()
  // What this account may hand out (`RoleEnum.provisionableRoles()`, decision D14).
  const { data: user } = useCurrentUser()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [viewing, setViewing] = useState<User | null>(null)
  const [resetting, setResetting] = useState<User | null>(null)
  const [deleting, setDeleting] = useState<User | null>(null)

  const usersQuery = useQuery({
    queryKey: queryKeys.users(search),
    queryFn: () => listUsers(search),
  })
  const rolesQuery = useQuery({
    queryKey: queryKeys.roleOptions,
    queryFn: listRoleOptions,
  })
  // The scope pickers of the form: a zonal account names a zone, a school-level
  // one a school (D12). A school office sees its own campus instead, read-only.
  const zonesQuery = useQuery({
    queryKey: queryKeys.zoneOptions,
    queryFn: listZoneOptions,
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
  })

  const saveMutation = useSaveMutation<UserInput>({
    resourceKey: ['users'],
    create: createUser,
    update: updateUser,
    createdMessage: 'User created',
    updatedMessage: 'User updated',
    // A role edit also renames what every user row shows.
    alsoInvalidate: [['roles']],
  })
  const deleteMutation = useDeleteMutation<User>({
    resourceKey: ['users'],
    remove: deleteUser,
    successMessage: 'User deleted',
    onDeleted: () => setDeleting(null),
  })
  // The reset is its own endpoint (`POST /api/users/{id}/password` → 204) and
  // ends that account's sessions, so it is not part of the CRUD save.
  const resetMutation = useMutation({
    mutationFn: ({ user, password }: { user: User; password: string }) =>
      resetUserPassword(user.id, password),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('Password reset. That account was signed out.')
      setResetting(null)
    },
  })

  // `useTableUrlState` speaks `NavigateFn`; the page owns the actual navigation.
  const navigate: NavigateFn = useCallback(
    (options) => {
      if (options.search === true) return
      const next =
        typeof options.search === 'function'
          ? options.search(search)
          : options.search
      onSearchChange(next as Partial<UserSearch>)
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
        defaultPageSize: USER_DEFAULT_PAGE_SIZE,
        pageNumbering: 'zero-based',
      },
    })

  const { sorting, onSortingChange } = useServerSort({
    sort: search.sort,
    sortableFields: USER_SORT_FIELDS,
    fallbackSort: USER_DEFAULT_SORT,
    onSortChange: (sort) => onSearchChange({ sort, page: 0 }),
  })

  // Column ids are the backend sort keys, so a header click maps 1:1.
  const columns = useMemo(
    () =>
      userColumns({
        onView: setViewing,
        onEdit: (user) => {
          setEditing(user)
          setFormOpen(true)
        },
        onResetPassword: setResetting,
        onDelete: setDeleting,
      }),
    []
  )

  const page = usersQuery.data
  const users = page?.content ?? []

  const table = useReactTable({
    data: users,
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
        { label: 'Username', value: viewing.fields.username },
        { label: 'Role', value: viewing.fields.role.label },
        { label: 'Zone', value: viewing.fields.zone?.label ?? '—' },
        { label: 'School', value: viewing.fields.school?.label ?? '—' },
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
          permission='users:write'
          title='Users & roles'
          description='Staff accounts and the role each one signs in with.'
        >
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <Plus />
            Add user
          </Button>
        </PageHeading>

        <div className='mb-4'>
          <ModuleTabs
            value='/system/users-and-roles'
            tabs={USERS_AND_ROLES_TABS}
          />
        </div>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            {usersQuery.isError ? (
              <ListError
                title='Users could not be loaded.'
                message={normalizeApiError(usersQuery.error).message}
                onRetry={() => void usersQuery.refetch()}
              />
            ) : !page ? (
              <ListSkeleton rows={5} />
            ) : (
              <>
                {/* `/api/users` has no filters, so the toolbar only carries column visibility. */}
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
                            <ListEmpty message='No users yet. Add the first account to get started.' />
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className='flex flex-col gap-3'>
                  <span className='text-sm text-muted-foreground'>
                    {page.totalElements} user
                    {page.totalElements === 1 ? '' : 's'}
                  </span>
                  <DataTablePagination table={table} />
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </Main>

      <UserFormDialog
        open={formOpen}
        user={editing}
        roles={rolesQuery.data ?? []}
        zones={zonesQuery.data ?? []}
        schools={schoolsQuery.data ?? []}
        provisionableRoles={user?.provisionableRoles ?? []}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ id: editing?.id ?? null, input })
        }
      />
      <ResetPasswordDialog
        user={resetting}
        pending={resetMutation.isPending}
        onOpenChange={(open) => !open && setResetting(null)}
        onSubmit={(user, password) =>
          resetMutation.mutateAsync({ user, password })
        }
      />
      <RecordDetailsDialog
        open={!!viewing}
        title='User details'
        description='The account and its audit trail. Passwords are never returned.'
        rows={detailRows}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteRecordDialog
        open={!!deleting}
        title='Delete user?'
        description={
          <>
            This will remove {deleting?.fields.username} from active accounts.
            Their sessions end immediately and they can no longer sign in.
          </>
        }
        confirmLabel='Delete user'
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting)
        }}
      />
    </>
  )
}
