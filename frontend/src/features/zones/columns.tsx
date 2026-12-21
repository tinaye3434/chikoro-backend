import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, School, Trash2 } from 'lucide-react'
import type { Zone } from '@/api/zones'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { ZONE_STATUS_LABELS } from './schema'

type ZoneColumnActions = {
  onView: (zone: Zone) => void
  onSchools: (zone: Zone) => void
  onEdit: (zone: Zone) => void
  onDelete: (zone: Zone) => void
}

/**
 * Column definitions for the zones table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`. Only `name` and
 * `status` are sortable (see `ZONE_SORT_FIELDS`); `/api/zones` has no filters, so
 * there is no facet column either.
 *
 * The "Schools in this zone" button is not wrapped in `<Can>`: every signed-in
 * role may read which schools a zone supervises, and the dialog itself shows the
 * assignment form only to a holder of `zone-schools:write` (D21).
 */
export function zoneColumns({
  onView,
  onSchools,
  onEdit,
  onDelete,
}: ZoneColumnActions): ColumnDef<Zone>[] {
  return [
    {
      id: 'name',
      accessorFn: (zone) => zone.fields.name,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.name}</span>
      ),
    },
    {
      id: 'status',
      accessorFn: (zone) => zone.fields.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const status = row.original.fields.status
        return (
          <Badge variant={status === 'ACTIVE' ? 'default' : 'secondary'}>
            {ZONE_STATUS_LABELS[status]}
          </Badge>
        )
      },
    },
    {
      id: 'email',
      accessorFn: (zone) => zone.fields.email,
      enableSorting: false,
      header: () => <span>Email</span>,
      cell: ({ row }) => row.original.fields.email || '—',
    },
    {
      id: 'phoneNumber',
      accessorFn: (zone) => zone.fields.phoneNumber,
      enableSorting: false,
      header: () => <span>Phone</span>,
      cell: ({ row }) => row.original.fields.phoneNumber || '—',
    },
    {
      id: 'address',
      accessorFn: (zone) => zone.fields.address,
      enableSorting: false,
      header: () => <span>Address</span>,
      cell: ({ row }) => (
        <span className='line-clamp-2 max-w-[24rem] text-muted-foreground'>
          {row.original.fields.address || '—'}
        </span>
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (zone) => zone.audit.updatedAt,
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
        const zone = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='Schools in this zone'
              onClick={() => onSchools(zone)}
            >
              <School />
            </Button>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View zone'
              onClick={() => onView(zone)}
            >
              <Eye />
            </Button>
            <Can permission='zones:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit zone'
                onClick={() => onEdit(zone)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='zones:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete zone'
                onClick={() => onDelete(zone)}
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
