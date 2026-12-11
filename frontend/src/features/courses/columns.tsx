import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Course } from '@/api/courses'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type CourseColumnActions = {
  onView: (course: Course) => void
  onEdit: (course: Course) => void
  onDelete: (course: Course) => void
}

/**
 * Column definitions for the courses table. Column ids **are** the backend sort
 * field names: `useServerSort` writes them straight into `?sort=`.
 * Only `code` and `name` are sortable (see `COURSE_SORT_FIELDS`).
 */
export function courseColumns({
  onView,
  onEdit,
  onDelete,
}: CourseColumnActions): ColumnDef<Course>[] {
  return [
    {
      id: 'code',
      accessorFn: (course) => course.fields.code,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Code' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.code}</span>
      ),
    },
    {
      id: 'name',
      accessorFn: (course) => course.fields.name,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Name' />
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (course) => course.audit.updatedAt,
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
        const course = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View course'
              onClick={() => onView(course)}
            >
              <Eye />
            </Button>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit course'
                onClick={() => onEdit(course)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='catalogue:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete course'
                onClick={() => onDelete(course)}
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
