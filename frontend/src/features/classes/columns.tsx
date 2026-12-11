import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { SchoolClass } from '@/api/school-classes'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type ClassColumnActions = {
  onView: (schoolClass: SchoolClass) => void
  onEdit: (schoolClass: SchoolClass) => void
  onDelete: (schoolClass: SchoolClass) => void
}

/**
 * Column definitions for the classes table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`. Only `name`
 * is sortable (see `CLASS_SORT_FIELDS`); `school` is the faceted filter column.
 */
export function classColumns({
  onView,
  onEdit,
  onDelete,
}: ClassColumnActions): ColumnDef<SchoolClass>[] {
  return [
    {
      id: 'name',
      accessorFn: (schoolClass) => schoolClass.fields.name,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.name}</span>
      ),
    },
    {
      id: 'programme',
      accessorFn: (schoolClass) => schoolClass.fields.programme.label,
      enableSorting: false,
      header: () => <span>Programme</span>,
    },
    {
      id: 'school',
      accessorFn: (schoolClass) => schoolClass.fields.school.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>School</span>,
    },
    {
      id: 'startAcademicYear',
      accessorFn: (schoolClass) => schoolClass.fields.startAcademicYear.label,
      enableSorting: false,
      header: () => <span>Starts</span>,
    },
    {
      id: 'endAcademicYear',
      accessorFn: (schoolClass) => schoolClass.fields.endAcademicYear.label,
      enableSorting: false,
      header: () => <span>Ends</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (schoolClass) => schoolClass.audit.updatedAt,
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
        const schoolClass = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View class'
              onClick={() => onView(schoolClass)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit class'
                onClick={() => onEdit(schoolClass)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete class'
                onClick={() => onDelete(schoolClass)}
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
