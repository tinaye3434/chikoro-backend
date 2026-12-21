import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { ClassCourse } from '@/api/class-courses'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type ClassCourseColumnActions = {
  onView: (offering: ClassCourse) => void
  onEdit: (offering: ClassCourse) => void
  onDelete: (offering: ClassCourse) => void
}

/**
 * Column definitions for the offerings table. Column ids **are** the backend
 * sort keys — including the dotted ones (`course.name`) — so `useServerSort`
 * writes them straight into `?sort=`. The same ids drive the faceted filters,
 * which is why the class-year column is keyed on
 * `classAcademicYear.schoolClass.name`: the study year lives on the enrolment
 * (D23), so the class year itself is identified by its class name.
 *
 * The `classAcademicYear` `Reference` carries only the class name, so the cell
 * shows the class and the facet badge carries the year.
 */
export function classCourseColumns({
  onView,
  onEdit,
  onDelete,
}: ClassCourseColumnActions): ColumnDef<ClassCourse>[] {
  return [
    {
      id: 'course.name',
      accessorFn: (offering) => offering.fields.course.label,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Course' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.course.label}</span>
      ),
    },
    {
      id: 'lecturer.lastName',
      accessorFn: (offering) => offering.fields.lecturer.label,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Lecturer' />
      ),
    },
    {
      id: 'classAcademicYear.schoolClass.name',
      accessorFn: (offering) => offering.fields.classAcademicYear.label,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Class' />
      ),
    },
    {
      id: 'updatedAt',
      accessorFn: (offering) => offering.audit.updatedAt,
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
        const offering = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View offering'
              onClick={() => onView(offering)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit offering'
                onClick={() => onEdit(offering)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete offering'
                onClick={() => onDelete(offering)}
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
