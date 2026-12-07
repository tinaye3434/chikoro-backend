import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import {
  createStudent,
  deleteStudent,
  listSchools,
  listStudents,
  listUsers,
  updateStudent,
  type Student,
  type StudentInput,
} from '@/api/students'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { StudentFormDialog } from './student-form-dialog'

export type StudentSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

type Props = {
  search: StudentSearch
  onSearchChange: (next: Partial<StudentSearch>) => void
}

export function StudentsPage({ search, onSearchChange }: Props) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<Student | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [viewing, setViewing] = useState<Student | null>(null)
  const [deleting, setDeleting] = useState<Student | null>(null)
  const params = useMemo(() => ({ ...search }), [search])

  const studentsQuery = useQuery({
    queryKey: queryKeys.students(params),
    queryFn: () => listStudents(params),
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schools,
    queryFn: listSchools,
  })
  const usersQuery = useQuery({ queryKey: queryKeys.users, queryFn: listUsers })

  const saveMutation = useMutation({
    mutationFn: ({
      student,
      input,
    }: {
      student: Student | null
      input: StudentInput
    }) => (student ? updateStudent(student.id, input) : createStudent(input)),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['students'] })
      toast.success(variables.student ? 'Student updated' : 'Student created')
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (student: Student) => deleteStudent(student.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['students'] })
      setDeleting(null)
      toast.success('Student deleted')
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })

  function changeSort(field: string) {
    const [currentField, currentDirection = 'asc'] = search.sort.split(',')
    const direction =
      currentField === field && currentDirection === 'asc' ? 'desc' : 'asc'
    onSearchChange({ sort: `${field},${direction}`, page: 0 })
  }

  const page = studentsQuery.data
  const students = page?.content ?? []
  const schools = schoolsQuery.data ?? []
  const users = usersQuery.data ?? []

  return (
    <>
      <Header>
        <div className='me-auto text-sm font-medium text-muted-foreground'>
          Student administration
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <div className='mb-6 flex flex-wrap items-start justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>Students</h1>
            <p className='text-muted-foreground'>
              Manage student profiles and their linked school accounts.
            </p>
          </div>
          <Button
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
            disabled={schoolsQuery.isPending || usersQuery.isPending}
          >
            <Plus />
            Add student
          </Button>
        </div>

        <Card>
          <CardContent className='space-y-4 pt-6'>
            <div className='flex flex-wrap items-center gap-3'>
              <Select
                value={search.schoolId ? String(search.schoolId) : 'all'}
                onValueChange={(value) =>
                  onSearchChange({
                    schoolId: value === 'all' ? undefined : Number(value),
                    page: 0,
                  })
                }
              >
                <SelectTrigger className='w-64'>
                  <SelectValue placeholder='All schools' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>All schools</SelectItem>
                  {schools.map((school) => (
                    <SelectItem key={school.id} value={String(school.id)}>
                      {school.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span className='text-sm text-muted-foreground'>
                {page
                  ? `${page.totalElements} student${page.totalElements === 1 ? '' : 's'}`
                  : 'Loading students…'}
              </span>
            </div>

            {studentsQuery.isError ? (
              <div className='rounded-md border border-destructive/30 bg-destructive/5 p-6 text-sm'>
                <p className='font-medium text-destructive'>
                  Students could not be loaded.
                </p>
                <p className='mt-1 text-muted-foreground'>
                  {normalizeApiError(studentsQuery.error).message}
                </p>
                <Button
                  className='mt-4'
                  variant='outline'
                  onClick={() => studentsQuery.refetch()}
                >
                  Try again
                </Button>
              </div>
            ) : studentsQuery.isPending ? (
              <div className='space-y-3'>
                {Array.from({ length: 5 }, (_, index) => (
                  <Skeleton key={index} className='h-12 w-full' />
                ))}
              </div>
            ) : (
              <div className='overflow-x-auto rounded-md border'>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableHead
                        label='Student number'
                        field='studentNumber'
                        search={search}
                        onSort={changeSort}
                      />
                      <SortableHead
                        label='First name'
                        field='firstName'
                        search={search}
                        onSort={changeSort}
                      />
                      <SortableHead
                        label='Surname'
                        field='surname'
                        search={search}
                        onSort={changeSort}
                      />
                      <SortableHead
                        label='Email'
                        field='email'
                        search={search}
                        onSort={changeSort}
                      />
                      <TableHead>Phone</TableHead>
                      <TableHead>School</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className='text-right'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.length ? (
                      students.map((student) => (
                        <TableRow key={student.id}>
                          <TableCell className='font-medium'>
                            {student.fields.studentNumber}
                          </TableCell>
                          <TableCell>{student.fields.firstName}</TableCell>
                          <TableCell>{student.fields.surname}</TableCell>
                          <TableCell>{student.fields.email}</TableCell>
                          <TableCell>
                            {student.fields.phoneNumber || '—'}
                          </TableCell>
                          <TableCell>{student.fields.school.label}</TableCell>
                          <TableCell>
                            {new Date(
                              student.audit.updatedAt
                            ).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className='flex justify-end gap-1'>
                              <Button
                                size='icon'
                                variant='ghost'
                                aria-label='View student'
                                onClick={() => setViewing(student)}
                              >
                                <Eye />
                              </Button>
                              <Button
                                size='icon'
                                variant='ghost'
                                aria-label='Edit student'
                                onClick={() => {
                                  setEditing(student)
                                  setFormOpen(true)
                                }}
                              >
                                <Pencil />
                              </Button>
                              <Button
                                size='icon'
                                variant='ghost'
                                aria-label='Delete student'
                                onClick={() => setDeleting(student)}
                              >
                                <Trash2 />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={8}
                          className='h-28 text-center text-muted-foreground'
                        >
                          No students match the selected school.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}

            {page && (
              <Pagination
                page={page.number}
                totalPages={page.totalPages}
                size={search.size}
                onChange={(next) => onSearchChange(next)}
              />
            )}
          </CardContent>
        </Card>
      </Main>

      <StudentFormDialog
        open={formOpen}
        student={editing}
        schools={schools}
        users={users}
        onOpenChange={setFormOpen}
        onSubmit={(input) =>
          saveMutation.mutateAsync({ student: editing, input })
        }
      />
      <StudentDetails
        student={viewing}
        onOpenChange={(open) => !open && setViewing(null)}
      />
      <DeleteDialog
        student={deleting}
        pending={deleteMutation.isPending}
        onOpenChange={(open) => !open && setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting)}
      />
    </>
  )
}

function SortableHead({
  label,
  field,
  search,
  onSort,
}: {
  label: string
  field: string
  search: StudentSearch
  onSort: (field: string) => void
}) {
  const [active, direction] = search.sort.split(',')
  return (
    <TableHead>
      <Button
        variant='ghost'
        className='-ml-3 h-8'
        onClick={() => onSort(field)}
      >
        {label}
        {active === field &&
          (direction === 'desc' ? <ArrowDown /> : <ArrowUp />)}
      </Button>
    </TableHead>
  )
}

function Pagination({
  page,
  totalPages,
  size,
  onChange,
}: {
  page: number
  totalPages: number
  size: number
  onChange: (next: Partial<StudentSearch>) => void
}) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <div className='flex items-center gap-2 text-sm text-muted-foreground'>
        <span>Rows per page</span>
        <Select
          value={String(size)}
          onValueChange={(value) => onChange({ size: Number(value), page: 0 })}
        >
          <SelectTrigger className='w-20'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[10, 20, 50, 100].map((value) => (
              <SelectItem key={value} value={String(value)}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className='flex items-center gap-2'>
        <span className='text-sm text-muted-foreground'>
          Page {totalPages ? page + 1 : 0} of {totalPages}
        </span>
        <Button
          variant='outline'
          size='sm'
          disabled={page <= 0}
          onClick={() => onChange({ page: page - 1 })}
        >
          Previous
        </Button>
        <Button
          variant='outline'
          size='sm'
          disabled={page + 1 >= totalPages}
          onClick={() => onChange({ page: page + 1 })}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

function StudentDetails({
  student,
  onOpenChange,
}: {
  student: Student | null
  onOpenChange: (open: boolean) => void
}) {
  if (!student) return null
  const rows = [
    ['Student number', student.fields.studentNumber],
    ['Name', `${student.fields.firstName} ${student.fields.surname}`],
    ['Email', student.fields.email],
    ['Phone', student.fields.phoneNumber || '—'],
    ['Address', student.fields.address || '—'],
    ['School', student.fields.school.label],
    ['User account', student.fields.user.label],
    ['Created', new Date(student.audit.createdAt).toLocaleString()],
    ['Updated', new Date(student.audit.updatedAt).toLocaleString()],
  ]
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Student details</DialogTitle>
          <DialogDescription>
            Full student and audit information.
          </DialogDescription>
        </DialogHeader>
        <dl className='grid gap-3 sm:grid-cols-2'>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className='text-xs font-medium text-muted-foreground uppercase'>
                {label}
              </dt>
              <dd className='mt-1 text-sm'>{value}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({
  student,
  pending,
  onOpenChange,
  onConfirm,
}: {
  student: Student | null
  pending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <AlertDialog open={!!student} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete student?</AlertDialogTitle>
          <AlertDialogDescription>
            This will remove {student?.fields.firstName}{' '}
            {student?.fields.surname} from active student records. This action
            cannot be undone from the frontend.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(event) => {
              event.preventDefault()
              onConfirm()
            }}
          >
            {pending ? 'Deleting…' : 'Delete student'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
