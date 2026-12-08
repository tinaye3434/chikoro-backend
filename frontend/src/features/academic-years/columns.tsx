import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { AcademicYear } from '@/api/academic-years'
import { formatIsoDate } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { AdminOnly } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type AcademicYearColumnActions = {
  onView: (academicYear: AcademicYear) => void
  onEdit: (academicYear: AcademicYear) => void
  onDelete: (academicYear: AcademicYear) => void
}

/**
 * Column definitions for the academic years table. Column ids **are** the
 * backend sort field names: `useServerSort` writes them straight into `?sort=`.
 * Only `name`, `startDate` and `endDate` are sortable (see
 * `ACADEMIC_YEAR_SORT_FIELDS`).
 */
export function academicYearColumns({
  onView,
  onEdit,
  onDelete,
}: AcademicYearColumnActions): ColumnDef<AcademicYear>[] {
  return [
    {
      id: 'name',
      accessorFn: (academicYear) => academicYear.fields.name,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.name}</span>
      ),
    },
    {
      id: 'startDate',
      accessorFn: (academicYear) => academicYear.fields.startDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Starts' />
      ),
      cell: ({ row }) => formatIsoDate(row.original.fields.startDate),
    },
    {
      id: 'endDate',
      accessorFn: (academicYear) => academicYear.fields.endDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Ends' />
      ),
      cell: ({ row }) => formatIsoDate(row.original.fields.endDate),
    },
    {
      id: 'school',
      accessorFn: (academicYear) => academicYear.fields.school.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>School</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (academicYear) => academicYear.audit.updatedAt,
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
        const academicYear = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View academic year'
              onClick={() => onView(academicYear)}
            >
              <Eye />
            </Button>
            <AdminOnly>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit academic year'
                onClick={() => onEdit(academicYear)}
              >
                <Pencil />
              </Button>
            </AdminOnly>
            <AdminOnly>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete academic year'
                onClick={() => onDelete(academicYear)}
              >
                <Trash2 />
              </Button>
            </AdminOnly>
          </div>
        )
      },
    },
  ]
}
