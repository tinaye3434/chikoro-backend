import type { ColumnDef } from '@tanstack/react-table'
import { Eye, KeyRound, Pencil, Trash2 } from 'lucide-react'
import type { User } from '@/api/users'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type UserColumnActions = {
  onView: (user: User) => void
  onEdit: (user: User) => void
  onResetPassword: (user: User) => void
  onDelete: (user: User) => void
}

/**
 * Column definitions for the users table. Column ids **are** the backend sort
 * field names, and only `username` is sortable (see `USER_SORT_FIELDS`) — the
 * role is a join the controller does not allow-list.
 */
export function userColumns({
  onView,
  onEdit,
  onResetPassword,
  onDelete,
}: UserColumnActions): ColumnDef<User>[] {
  return [
    {
      id: 'username',
      accessorFn: (user) => user.fields.username,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Username' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.username}</span>
      ),
    },
    {
      id: 'role',
      accessorFn: (user) => user.fields.role.label,
      enableSorting: false,
      header: () => <span>Role</span>,
      cell: ({ row }) => row.original.fields.role.label,
    },
    {
      id: 'updatedAt',
      accessorFn: (user) => user.audit.updatedAt,
      enableSorting: false,
      header: () => <span>Updated</span>,
      cell: ({ row }) =>
        new Date(row.original.audit.updatedAt).toLocaleDateString(),
    },
    {
      id: 'actions',
      enableSorting: false,
      enableHiding: false,
      header: () => <div className='text-right'>Actions</div>,
      meta: { tdClassName: 'text-right' },
      cell: ({ row }) => {
        const user = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View user'
              onClick={() => onView(user)}
            >
              <Eye />
            </Button>
            <Can permission='users:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit user'
                onClick={() => onEdit(user)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='users:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Reset password'
                onClick={() => onResetPassword(user)}
              >
                <KeyRound />
              </Button>
            </Can>
            <Can permission='users:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete user'
                onClick={() => onDelete(user)}
              >
                <Trash2 />
              </Button>
            </Can>
          </div>
        )
      },
    },
  ]
}
