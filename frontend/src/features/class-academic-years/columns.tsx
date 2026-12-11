import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { ClassAcademicYear } from '@/api/class-academic-years'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type ClassYearColumnActions = {
  onView: (classYear: ClassAcademicYear) => void
  onEdit: (classYear: ClassAcademicYear) => void
  onDelete: (classYear: ClassAcademicYear) => void
}

/**
 * Column definitions for the class years table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`. Only
 * `studyYear` is sortable (see `CLASS_YEAR_SORT_FIELDS`); `schoolClass` and
 * `academicYear` are the faceted filter columns.
 */
export function classYearColumns({
  onView,
  onEdit,
  onDelete,
}: ClassYearColumnActions): ColumnDef<ClassAcademicYear>[] {
  return [
    {
      id: 'studyYear',
      accessorFn: (classYear) => classYear.fields.studyYear,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Study year' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.studyYear}</span>
      ),
    },
    {
      id: 'schoolClass',
      accessorFn: (classYear) => classYear.fields.schoolClass.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>Class</span>,
    },
    {
      id: 'academicYear',
      accessorFn: (classYear) => classYear.fields.academicYear.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>Academic year</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (classYear) => classYear.audit.updatedAt,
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
        const classYear = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View class year'
              onClick={() => onView(classYear)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit class year'
                onClick={() => onEdit(classYear)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete class year'
                onClick={() => onDelete(classYear)}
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
