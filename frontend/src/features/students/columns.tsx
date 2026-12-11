import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { Student } from '@/api/students'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'

type StudentColumnActions = {
  onView: (student: Student) => void
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
}

/**
 * Column definitions for the students table. Column ids **are** the backend
 * sort field names: `useServerSort` writes them straight into `?sort=`.
 * Only the four allow-listed fields are sortable (see `STUDENT_SORT_FIELDS`).
 */
export function studentColumns({
  onView,
  onEdit,
  onDelete,
}: StudentColumnActions): ColumnDef<Student>[] {
  return [
    {
      id: 'studentNumber',
      accessorFn: (student) => student.fields.studentNumber,
      enableHiding: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Student number' />
      ),
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.studentNumber}</span>
      ),
    },
    {
      id: 'firstName',
      accessorFn: (student) => student.fields.firstName,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='First name' />
      ),
    },
    {
      id: 'surname',
      accessorFn: (student) => student.fields.surname,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Surname' />
      ),
    },
    {
      id: 'email',
      accessorFn: (student) => student.fields.email,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Email' />
      ),
    },
    {
      id: 'phoneNumber',
      accessorFn: (student) => student.fields.phoneNumber,
      enableSorting: false,
      header: () => <span>Phone</span>,
      cell: ({ row }) => row.original.fields.phoneNumber || '—',
    },
    {
      id: 'school',
      accessorFn: (student) => student.fields.school.label,
      enableSorting: false,
      enableHiding: false,
      header: () => <span>School</span>,
    },
    {
      id: 'updatedAt',
      accessorFn: (student) => student.audit.updatedAt,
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
        const student = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View student'
              onClick={() => onView(student)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit student'
                onClick={() => onEdit(student)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete student'
                onClick={() => onDelete(student)}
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
