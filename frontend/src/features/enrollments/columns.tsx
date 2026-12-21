import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { StudentEnrollment } from '@/api/student-enrollments'
import { formatIsoDate } from '@/lib/dates'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { ENROLLMENT_STATUS_LABELS } from './schema'

type EnrollmentColumnActions = {
  onView: (enrollment: StudentEnrollment) => void
  onEdit: (enrollment: StudentEnrollment) => void
  onDelete: (enrollment: StudentEnrollment) => void
}

const STATUS_VARIANTS = {
  ENROLLED: 'default',
  COMPLETED: 'secondary',
  WITHDRAWN: 'outline',
} as const

/**
 * Column definitions for the enrollments table. Column ids **are** the backend
 * sort keys, which is why the two `Reference` columns (`student`,
 * `classAcademicYear`) are unsortable: they are joins, not columns.
 *
 * The `student` `Reference` carries only the student number and the
 * `classAcademicYear` one only the class name (see `EntityMapper`), so the
 * facets — which are built from `listStudentOptions()`/`listClassYearOptions()`
 * — are where the full labels live.
 */
export function enrollmentColumns({
  onView,
  onEdit,
  onDelete,
}: EnrollmentColumnActions): ColumnDef<StudentEnrollment>[] {
  return [
    {
      id: 'student',
      accessorFn: (enrollment) => enrollment.fields.student.label,
      enableHiding: false,
      header: () => <span>Student number</span>,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.student.label}</span>
      ),
    },
    {
      id: 'classAcademicYear',
      accessorFn: (enrollment) => enrollment.fields.classAcademicYear.label,
      enableSorting: false,
      header: () => <span>Class</span>,
    },
    {
      id: 'studyYear',
      accessorFn: (enrollment) => enrollment.fields.studyYear,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Study year' />
      ),
    },
    {
      id: 'enrollmentDate',
      accessorFn: (enrollment) => enrollment.fields.enrollmentDate,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Enrolled on' />
      ),
      cell: ({ row }) => formatIsoDate(row.original.fields.enrollmentDate),
    },
    {
      id: 'status',
      accessorFn: (enrollment) => enrollment.fields.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Status' />
      ),
      cell: ({ row }) => {
        const status = row.original.fields.status
        return (
          <Badge variant={STATUS_VARIANTS[status]}>
            {ENROLLMENT_STATUS_LABELS[status]}
          </Badge>
        )
      },
    },
    {
      id: 'updatedAt',
      accessorFn: (enrollment) => enrollment.audit.updatedAt,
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
        const enrollment = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View enrollment'
              onClick={() => onView(enrollment)}
            >
              <Eye />
            </Button>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit enrollment'
                onClick={() => onEdit(enrollment)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='school-data:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete enrollment'
                onClick={() => onDelete(enrollment)}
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
