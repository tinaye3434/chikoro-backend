import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Role } from '@/api/roles'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type RoleColumnActions = {
  onView: (role: Role) => void
  onEdit: (role: Role) => void
  onDelete: (role: Role) => void
}

/**
 * Column definitions for the roles table. Column ids **are** the backend sort
 * field names; only `name` is sortable (see `ROLE_SORT_FIELDS`).
 */
export function roleColumns({
  onView,
  onEdit,
  onDelete,
}: RoleColumnActions): ColumnDef<Role>[] {
  return [
    {
      id: 'name',
      accessorFn: (role) => role.fields.name,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.name}</span>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (role) => role.audit.updatedAt,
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
        const role = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View role'
              onClick={() => onView(role)}
            >
              <Eye />
            </Button>
            <Can permission='roles:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit role'
                onClick={() => onEdit(role)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='roles:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete role'
                onClick={() => onDelete(role)}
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
