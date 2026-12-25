import type { ColumnDef } from '@tanstack/react-table'
import { Eye } from 'lucide-react'
import type { StudentEnrollment } from '@/api/student-enrollments'
import { formatIsoDate } from '@/lib/dates'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTableColumnHeader } from '@/components/data-table'
import { ENROLLMENT_STATUS_LABELS } from './schema'

type EnrollmentColumnActions = {
  onView: (enrollment: StudentEnrollment) => void
}

const STATUS_VARIANTS = {
  ENROLLED: 'default',
  COMPLETED: 'secondary',
  WITHDRAWN: 'outline',
  DEFERRED: 'outline',
} as const

/**
 * Column definitions for the enrollments table. Column ids **are** the backend
 * sort keys, which is why the three `Reference` columns (`student`,
 * `schoolClass`, `academicYear`) are unsortable: they are joins, not columns.
 *
 * The `student` `Reference` carries only the student number (see `EntityMapper`),
 * so the student facet — built from `listStudentOptions()` — is where the full
 * label lives; `schoolClass` and `academicYear` carry their names directly.
 */
export function enrollmentColumns({
  onView,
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
      id: 'programme',
      accessorFn: (enrollment) => enrollment.fields.programme.label,
      enableSorting: false,
      header: () => <span>Programme</span>,
    },
    {
      id: 'academicYear',
      accessorFn: (enrollment) => enrollment.fields.academicYear.label,
      enableSorting: false,
      header: () => <span>Academic year</span>,
    },
    {
      id: 'schoolClassName',
      accessorFn: (enrollment) => enrollment.fields.schoolClassName,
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
          </div>
        )
      },
    },
  ]
}
