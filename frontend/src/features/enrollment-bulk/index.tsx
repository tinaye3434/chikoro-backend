import { useMemo, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  listAcademicYearOptions,
  listAllClassOptions,
  listProgrammeOptions,
  listSchoolOptions,
  listStudentOptionsForSchool,
} from '@/api/lookups'
import {
  bulkEnrollStudents,
  type BulkEnrollmentReport,
} from '@/api/student-enrollments'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ConfigDrawer } from '@/components/config-drawer'
import { ModuleTabs, PageHeading } from '@/components/crud'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCan, useCurrentUser } from '@/features/auth/queries'
import { ENROLLMENT_TABS } from '@/features/enrollments/tabs'
import type { BulkEnrollmentSearch } from './search'

type Props = {
  search: BulkEnrollmentSearch
  onSearchChange: (next: Partial<BulkEnrollmentSearch>) => void
}

export function EnrollmentBulkPage({ search, onSearchChange }: Props) {
  const [selected, setSelected] = useState<number[]>([])
  const [defaultClass, setDefaultClass] = useState<number>()
  const [overrides, setOverrides] = useState<Record<number, number>>({})
  const [studentFilter, setStudentFilter] = useState('')
  const [report, setReport] = useState<BulkEnrollmentReport | null>(null)
  const { data: user } = useCurrentUser()
  const ownSchool = user?.school ?? null
  const schoolId = ownSchool?.id ?? search.schoolId
  const canWrite = useCan('school-data:write')
  const queryClient = useQueryClient()

  const years = useQuery({
    queryKey: ['academic-years', 'options'],
    queryFn: listAcademicYearOptions,
  })
  const programmes = useQuery({
    queryKey: ['programmes', 'options'],
    queryFn: listProgrammeOptions,
  })
  const schools = useQuery({
    queryKey: ['schools', 'options'],
    queryFn: listSchoolOptions,
    enabled: !ownSchool,
  })
  const students = useQuery({
    queryKey: ['students', 'options', { schoolId }],
    queryFn: () => listStudentOptionsForSchool(schoolId ?? 0),
    enabled: !!schoolId,
  })
  const classes = useQuery({
    queryKey: ['school-classes', 'options'],
    queryFn: listAllClassOptions,
  })
  const mutation = useMutation({
    mutationFn: bulkEnrollStudents,
    onSuccess: async (value) => {
      setReport(value)
      if (!value.dryRun) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['student-enrollments'] }),
        ])
      }
    },
  })

  const visibleStudents = useMemo(() => {
    const needle = studentFilter.trim().toLowerCase()
    return (students.data ?? []).filter((student) =>
      student.label.toLowerCase().includes(needle)
    )
  }, [studentFilter, students.data])
  const canReview =
    canWrite &&
    !!schoolId &&
    !!search.academicYearId &&
    !!search.programmeId &&
    !!search.studyYear &&
    selected.length > 0 &&
    !!defaultClass &&
    !mutation.isPending

  function invalidatePreview() {
    setReport(null)
  }

  function choose(next: Partial<BulkEnrollmentSearch>) {
    invalidatePreview()
    onSearchChange(next)
  }

  function changeCampus(value: number) {
    setSelected([])
    setDefaultClass(undefined)
    setOverrides({})
    choose({ schoolId: value })
  }

  function changeYear(value: number) {
    setDefaultClass(undefined)
    setOverrides({})
    choose({ academicYearId: value })
  }

  function toggleStudent(studentId: number) {
    invalidatePreview()
    setSelected((current) =>
      current.includes(studentId)
        ? current.filter((id) => id !== studentId)
        : [...current, studentId]
    )
  }

  function submit(dryRun: boolean) {
    if (
      !canReview ||
      !schoolId ||
      !search.academicYearId ||
      !search.programmeId ||
      !search.studyYear
    )
      return
    mutation.mutate({
      dryRun,
      schoolId,
      academicYearId: search.academicYearId,
      programmeId: search.programmeId,
      studyYear: search.studyYear,
      enrollmentDate: search.enrollmentDate,
      students: selected.map((studentId) => ({
        studentId,
        schoolClassId: overrides[studentId] ?? defaultClass!,
      })),
    })
  }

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
        <ModuleTabs value='/people/enrollments/new' tabs={ENROLLMENT_TABS} />
        <PageHeading
          permission='school-data:write'
          title='Enroll students'
          description='Enroll students into a programme, academic year, study year and class.'
        />

        <div className='grid gap-4 lg:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Enrollment details</CardTitle>
            </CardHeader>
            <CardContent className='grid gap-4 sm:grid-cols-2'>
              {ownSchool ? (
                <Field label='Campus'>
                  <p className='text-sm'>{ownSchool.label}</p>
                </Field>
              ) : (
                <Field label='Campus'>
                  <OptionSelect
                    value={search.schoolId}
                    placeholder='Choose campus'
                    options={schools.data ?? []}
                    onChange={changeCampus}
                  />
                </Field>
              )}
              <Field label='Academic year'>
                <OptionSelect
                  value={search.academicYearId}
                  placeholder='Choose year'
                  options={years.data ?? []}
                  onChange={changeYear}
                />
              </Field>
              <Field label='Programme'>
                <OptionSelect
                  value={search.programmeId}
                  placeholder='Choose programme'
                  options={programmes.data ?? []}
                  onChange={(programmeId) => choose({ programmeId })}
                />
              </Field>
              <Field label='Study year'>
                <Input
                  type='number'
                  min={1}
                  value={search.studyYear ?? ''}
                  onChange={(event) =>
                    choose({
                      studyYear: Number(event.target.value) || undefined,
                    })
                  }
                />
              </Field>
              <Field label='Enrollment date'>
                <Input
                  type='date'
                  value={search.enrollmentDate ?? ''}
                  onChange={(event) =>
                    choose({ enrollmentDate: event.target.value || undefined })
                  }
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Starting class</CardTitle>
            </CardHeader>
            <CardContent className='space-y-3'>
              <OptionSelect
                value={defaultClass}
                placeholder='Choose class'
                options={classes.data ?? []}
                onChange={(schoolClassId) => {
                  invalidatePreview()
                  setDefaultClass(schoolClassId)
                }}
              />
            </CardContent>
          </Card>
        </div>

        <Card className='mt-4'>
          <CardHeader>
            <CardTitle>Select students ({selected.length})</CardTitle>
          </CardHeader>
          <CardContent className='space-y-4'>
            <Input
              placeholder='Search students'
              value={studentFilter}
              onChange={(event) => setStudentFilter(event.target.value)}
            />
            <div className='max-h-72 overflow-auto rounded border'>
              {visibleStudents.map((student) => (
                <label
                  key={student.id}
                  className='flex items-center gap-3 border-b p-2 text-sm'
                >
                  <input
                    type='checkbox'
                    checked={selected.includes(student.id)}
                    onChange={() => toggleStudent(student.id)}
                  />
                  {student.label}
                </label>
              ))}
            </div>

            {selected.length > 0 && defaultClass && (
              <div className='space-y-3 rounded border p-3'>
                <p className='text-sm font-medium'>Optional class overrides</p>
                {selected.map((studentId) => (
                  <div
                    key={studentId}
                    className='grid gap-2 md:grid-cols-[minmax(12rem,1fr)_minmax(12rem,1fr)]'
                  >
                    <span className='text-sm'>
                      {
                        students.data?.find(
                          (student) => student.id === studentId
                        )?.label
                      }
                    </span>
                    <OptionSelect
                      value={overrides[studentId]}
                      placeholder={`Default: ${classes.data?.find((item) => item.id === defaultClass)?.label ?? 'choose above'}`}
                      options={classes.data ?? []}
                      onChange={(schoolClassId) => {
                        invalidatePreview()
                        setOverrides((current) => ({
                          ...current,
                          [studentId]: schoolClassId,
                        }))
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className='flex gap-2'>
              <Button disabled={!canReview} onClick={() => submit(true)}>
                Review
              </Button>
              <Button
                variant='secondary'
                disabled={!report?.dryRun || mutation.isPending}
                onClick={() => submit(false)}
              >
                Enroll students
              </Button>
            </div>
            {report && (
              <div className='space-y-2 text-sm'>
                <p>
                  {report.dryRun ? 'Review' : 'Result'}: {report.valid} ready,{' '}
                  {report.created} created, {report.skipped} skipped,{' '}
                  {report.failed} failed
                </p>
                {report.rows.map((row) => (
                  <p key={row.studentId}>
                    {row.studentLabel}: {row.status}
                    {row.message ? ` — ${row.message}` : ''}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </Main>
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='space-y-1'>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function OptionSelect({
  value,
  placeholder,
  options,
  onChange,
  disabled = false,
}: {
  value?: number
  placeholder: string
  options: Array<{ id: number; label: string }>
  onChange: (value: number) => void
  disabled?: boolean
}) {
  return (
    <Select
      disabled={disabled}
      value={value ? String(value) : ''}
      onValueChange={(next) => onChange(Number(next))}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.id} value={String(option.id)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
