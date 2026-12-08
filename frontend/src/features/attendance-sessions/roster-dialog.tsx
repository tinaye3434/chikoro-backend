import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, X } from 'lucide-react'
import {
  createAttendanceRecord,
  listAttendanceRecords,
  updateAttendanceRecord,
  type AttendanceRecord,
  type AttendanceRecordInput,
} from '@/api/attendance-records'
import type { AttendanceSession } from '@/api/attendance-sessions'
import { getClassCourse } from '@/api/class-courses'
import { normalizeApiError } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { listStudentEnrollments } from '@/api/student-enrollments'
import { formatIsoDate } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ListEmpty,
  ListError,
  ListSkeleton,
  useSaveMutation,
} from '@/components/crud'
import { presentLabel } from '@/features/attendance-records/schema'

type Props = {
  open: boolean
  session: AttendanceSession | null
  onOpenChange: (open: boolean) => void
}

/** One page of the roster: a class year rarely holds more than a hundred. */
const ROSTER_PAGE_SIZE = 100

/**
 * Marks a whole session in one place: the students who are actively enrolled in
 * the class year of the session's offering, each with a present/absent toggle.
 *
 * A record only stores `attendanceSessionId` (no `Reference`), so the class comes
 * from the offering (`getClassCourse`) and the students from
 * `student-enrollments?classAcademicYearId=…&status=ENROLLED`. The server still
 * enforces both rules (enrolled student, one record per session), so a `400`/`409`
 * is shown on the row that caused it.
 */
export function AttendanceRosterDialog({ open, session, onOpenChange }: Props) {
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})

  const offeringQuery = useQuery({
    queryKey: queryKeys.classCourse(session?.fields.classCourse.id ?? 0),
    queryFn: () => getClassCourse(session!.fields.classCourse.id),
    enabled: open && !!session,
  })
  const classAcademicYearId = offeringQuery.data?.fields.classAcademicYear.id

  const rosterQuery = useQuery({
    queryKey: queryKeys.studentEnrollments({
      classAcademicYearId,
      status: 'ENROLLED',
      size: ROSTER_PAGE_SIZE,
    }),
    queryFn: () =>
      listStudentEnrollments({
        page: 0,
        size: ROSTER_PAGE_SIZE,
        sort: 'enrollmentDate,asc',
        classAcademicYearId,
        status: 'ENROLLED',
      }),
    enabled: open && classAcademicYearId !== undefined,
  })

  const recordsQuery = useQuery({
    queryKey: queryKeys.attendanceRecords({
      attendanceSessionId: session?.id,
      size: ROSTER_PAGE_SIZE,
    }),
    queryFn: () =>
      listAttendanceRecords({
        page: 0,
        size: ROSTER_PAGE_SIZE,
        sort: 'id,asc',
        attendanceSessionId: session!.id,
      }),
    enabled: open && !!session,
  })

  const saveMutation = useSaveMutation<AttendanceRecordInput>({
    resourceKey: ['attendance-records'],
    create: createAttendanceRecord,
    update: updateAttendanceRecord,
    createdMessage: 'Attendance recorded',
    updatedMessage: 'Attendance updated',
  })

  // `variables` is only set while the mutation is pending, so it marks the row.
  const pendingStudentId = saveMutation.isPending
    ? saveMutation.variables?.input.studentId
    : undefined

  const recordsByStudent = useMemo(() => {
    const byStudent = new Map<number, AttendanceRecord>()
    for (const record of recordsQuery.data?.content ?? []) {
      byStudent.set(record.fields.student.id, record)
    }
    return byStudent
  }, [recordsQuery.data])

  function mark(studentId: number, present: boolean) {
    if (!session) return
    const existing = recordsByStudent.get(studentId)
    if (existing && existing.fields.present === present) return
    setRowErrors((errors) => {
      const next = { ...errors }
      delete next[studentId]
      return next
    })
    saveMutation
      .mutateAsync({
        id: existing?.id ?? null,
        input: {
          attendanceSessionId: session.id,
          studentId,
          status: present,
        },
      })
      .catch((error: unknown) => {
        setRowErrors((errors) => ({
          ...errors,
          [studentId]: normalizeApiError(error).message,
        }))
      })
  }

  const roster = rosterQuery.data
  const enrolled = roster?.content ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Mark the roster</DialogTitle>
          <DialogDescription>
            {session
              ? `${formatIsoDate(session.fields.sessionDate)} · ${session.fields.classCourse.label} · ${session.fields.term.label}`
              : 'Pick a session to mark.'}
          </DialogDescription>
        </DialogHeader>

        {offeringQuery.isError ? (
          <ListError
            title='The class of this session could not be loaded.'
            message={normalizeApiError(offeringQuery.error).message}
            onRetry={() => void offeringQuery.refetch()}
          />
        ) : rosterQuery.isError ? (
          <ListError
            title='The class roster could not be loaded.'
            message={normalizeApiError(rosterQuery.error).message}
            onRetry={() => void rosterQuery.refetch()}
          />
        ) : recordsQuery.isError ? (
          <ListError
            title='The attendance already marked could not be loaded.'
            message={normalizeApiError(recordsQuery.error).message}
            onRetry={() => void recordsQuery.refetch()}
          />
        ) : !roster ? (
          <ListSkeleton rows={6} />
        ) : enrolled.length ? (
          <div className='divide-y rounded-md border'>
            {enrolled.map((enrollment) => {
              const student = enrollment.fields.student
              const record = recordsByStudent.get(student.id)
              const present = record?.fields.present
              const error = rowErrors[student.id]
              return (
                <div
                  key={student.id}
                  className='flex flex-col gap-2 p-3 sm:flex-row sm:items-center'
                >
                  <div className='me-auto'>
                    <p className='text-sm font-medium'>{student.label}</p>
                    <p className='text-xs text-muted-foreground'>
                      {record
                        ? presentLabel(record.fields.present)
                        : 'Not marked yet'}
                    </p>
                    {error ? (
                      <p className='text-xs text-destructive'>{error}</p>
                    ) : null}
                  </div>
                  <div className='flex gap-2'>
                    <Button
                      size='sm'
                      variant={present === true ? 'default' : 'outline'}
                      disabled={pendingStudentId === student.id}
                      onClick={() => mark(student.id, true)}
                    >
                      <Check />
                      Present
                    </Button>
                    <Button
                      size='sm'
                      variant={present === false ? 'destructive' : 'outline'}
                      disabled={pendingStudentId === student.id}
                      onClick={() => mark(student.id, false)}
                    >
                      <X />
                      Absent
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <ListEmpty message='No student is enrolled in this class year yet.' />
        )}

        {roster && roster.totalElements > enrolled.length ? (
          <p className='text-xs text-muted-foreground'>
            Showing the first {enrolled.length} of {roster.totalElements}{' '}
            enrolled students. Use the records tab to mark the rest.
          </p>
        ) : null}

        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
