import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import {
  ENROLLMENT_STATUSES,
  type StudentEnrollment,
  type StudentEnrollmentInput,
} from '@/api/student-enrollments'
import type { Reference } from '@/api/types'
import { fromIsoDate, toIsoDate } from '@/lib/dates'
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DatePicker } from '@/components/date-picker'
import {
  ENROLLMENT_STATUS_LABELS,
  enrollmentSchema,
  type EnrollmentFormValues,
} from './schema'

type Props = {
  open: boolean
  enrollment: StudentEnrollment | null
  students: Reference[]
  classYears: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: StudentEnrollmentInput) => Promise<unknown>
}

/** Enrollments can be backdated or scheduled, so the calendar disables nothing. */
const allowAnyDate = () => false

/** A new enrollment starts at study year 1, today and `ENROLLED`. */
function emptyValues(): EnrollmentFormValues {
  return {
    studentId: 0,
    classAcademicYearId: 0,
    studyYear: 1,
    enrollmentDate: toIsoDate(new Date()),
    status: 'ENROLLED',
  }
}

export function EnrollmentFormDialog({
  open,
  enrollment,
  students,
  classYears,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<EnrollmentFormValues>({
    resolver: zodResolver(enrollmentSchema),
    defaultValues: emptyValues(),
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      enrollment
        ? {
            studentId: enrollment.fields.student.id,
            classAcademicYearId: enrollment.fields.classAcademicYear.id,
            studyYear: enrollment.fields.studyYear,
            enrollmentDate: enrollment.fields.enrollmentDate,
            status: enrollment.fields.status,
          }
        : emptyValues()
    )
  }, [enrollment, form, open])

  async function submit(values: EnrollmentFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A study year past the programme duration (400), a date outside the
      // academic year (400) and a second ENROLLED row in the same year (409) are
      // messages, not field errors, so they land in the root.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof EnrollmentFormValues, { message })
      }
      if (!Object.keys(normalized.fieldErrors).length) {
        form.setError('root', { message: normalized.message })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {enrollment ? 'Edit enrollment' : 'Add enrollment'}
          </DialogTitle>
          <DialogDescription>
            {enrollment
              ? 'Update the enrollment record.'
              : 'Enroll a student in a class year. The date must fall inside that year.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <SelectField
              control={form.control}
              name='studentId'
              label='Student'
              placeholder='Select a student'
              options={students}
            />
            <SelectField
              control={form.control}
              name='classAcademicYearId'
              label='Class year'
              placeholder='Select a class year'
              options={classYears}
            />
            <FormField
              control={form.control}
              name='studyYear'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Study year</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={1}
                      step={1}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value ?? ''}
                      onChange={(event) => {
                        const raw = event.target.value
                        field.onChange(raw === '' ? undefined : Number(raw))
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Which year of the programme the student sits at. Two
                    students of one class year can sit at different levels; it
                    cannot exceed the programme duration.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DateField
              control={form.control}
              name='enrollmentDate'
              label='Enrollment date'
              placeholder='Select the enrollment date'
            />
            <FormField
              control={form.control}
              name='status'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) =>
                      field.onChange(value as EnrollmentFormValues['status'])
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a status' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ENROLLMENT_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {ENROLLMENT_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    A student holds one enrolled row per academic year.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root?.message && (
              <p className='text-sm text-destructive sm:col-span-2'>
                {form.formState.errors.root.message}
              </p>
            )}
            <DialogFooter className='sm:col-span-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving…' : 'Save enrollment'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type SelectFieldProps = {
  control: ReturnType<typeof useForm<EnrollmentFormValues>>['control']
  name: 'studentId' | 'classAcademicYearId'
  label: string
  placeholder: string
  options: Reference[]
}

function SelectField({
  control,
  name,
  label,
  placeholder,
  options,
}: SelectFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className='flex flex-col'>
          <FormLabel>{label}</FormLabel>
          <Select
            value={field.value ? String(field.value) : ''}
            onValueChange={(value) => field.onChange(Number(value))}
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={String(option.id)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

type DateFieldProps = {
  control: ReturnType<typeof useForm<EnrollmentFormValues>>['control']
  name: 'enrollmentDate'
  label: string
  placeholder: string
}

function DateField({ control, name, label, placeholder }: DateFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className='flex flex-col'>
          <FormLabel>{label}</FormLabel>
          <DatePicker
            selected={fromIsoDate(field.value)}
            onSelect={(date) => field.onChange(date ? toIsoDate(date) : '')}
            placeholder={placeholder}
            disabled={allowAnyDate}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
