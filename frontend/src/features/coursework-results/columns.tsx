import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Pencil, Trash2 } from 'lucide-react'
import type { CourseworkResult } from '@/api/coursework-results'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/crud'
import { DataTableColumnHeader } from '@/components/data-table'
import { RESULT_STATUS_LABELS, formatMark } from '@/features/results/schema'

type CourseworkResultColumnActions = {
  onView: (result: CourseworkResult) => void
  onEdit: (result: CourseworkResult) => void
  onDelete: (result: CourseworkResult) => void
}

const STATUS_VARIANTS = {
  PASS: 'default',
  FAIL: 'outline',
} as const

/**
 * Column definitions for the coursework table. Column ids **are** the backend
 * sort keys: `mark`, `maxMark` and `status` are sortable, `student`, `term` and
 * `classCourse` are joins.
 *
 * A row carries the student number, the term name and a bare `classCourseId`
 * (see `EntityMapper`), so `classCourseLabels` — built from
 * `listClassCourseOptions()` — supplies the readable offering.
 */
export function courseworkResultColumns(
  { onView, onEdit, onDelete }: CourseworkResultColumnActions,
  classCourseLabels: Map<number, string>
): ColumnDef<CourseworkResult>[] {
  return [
    {
      id: 'student',
      accessorFn: (result) => result.fields.student.label,
      enableHiding: false,
      header: () => <span>Student number</span>,
      cell: ({ row }) => (
        <span className='font-medium'>{row.original.fields.student.label}</span>
      ),
    },
    {
      id: 'classCourse',
      accessorFn: (result) => result.fields.classCourseId,
      header: () => <span>Offering</span>,
      cell: ({ row }) => {
        const id = row.original.fields.classCourseId
        return classCourseLabels.get(id) ?? `Offering #${id}`
      },
    },
    {
      id: 'term',
      accessorFn: (result) => result.fields.term.label,
      header: () => <span>Term</span>,
    },
    {
      id: 'mark',
      accessorFn: (result) => result.fields.mark,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Mark' />
      ),
      cell: ({ row }) => (
        <span className='font-medium tabular-nums'>
          {formatMark(row.original.fields.mark)}
        </span>
      ),
    },
    {
      id: 'maxMark',
      accessorFn: (result) => result.fields.maxMark,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Out of' />
      ),
      cell: ({ row }) => (
        <span className='text-muted-foreground tabular-nums'>
          {formatMark(row.original.fields.maxMark)}
        </span>
      ),
    },
    {
      id: 'status',
      accessorFn: (result) => result.fields.status,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Result' />
      ),
      cell: ({ row }) => {
        const status = row.original.fields.status
        return (
          <Badge variant={STATUS_VARIANTS[status]}>
            {RESULT_STATUS_LABELS[status]}
          </Badge>
        )
      },
    },
    {
      id: 'updatedAt',
      accessorFn: (result) => result.audit.updatedAt,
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
        const result = row.original
        return (
          <div className='flex justify-end gap-1'>
            <Button
              size='icon'
              variant='ghost'
              aria-label='View result'
              onClick={() => onView(result)}
            >
              <Eye />
            </Button>
            <Can permission='results:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Edit result'
                onClick={() => onEdit(result)}
              >
                <Pencil />
              </Button>
            </Can>
            <Can permission='results:write'>
              <Button
                size='icon'
                variant='ghost'
                aria-label='Delete result'
                onClick={() => onDelete(result)}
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
