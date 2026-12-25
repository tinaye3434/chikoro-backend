import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  AttendanceRecord,
  AttendanceRecordInput,
} from '@/api/attendance-records'
import { normalizeApiError } from '@/api/client'
import type { Reference } from '@/api/types'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  attendanceRecordSchema,
  type AttendanceRecordFormValues,
} from './schema'

type Props = {
  open: boolean
  record: AttendanceRecord | null
  /** Sessions as `{ id, label }`, so a record can name its session. */
  sessions: Reference[]
  students: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: AttendanceRecordInput) => Promise<unknown>
}

/** Present is the default a teacher corrects, so a new record starts `true`. */
function emptyValues(): AttendanceRecordFormValues {
  return { attendanceSessionId: 0, studentId: 0, status: true }
}

export function AttendanceRecordFormDialog({
  open,
  record,
  sessions,
  students,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<AttendanceRecordFormValues>({
    resolver: zodResolver(attendanceRecordSchema),
    defaultValues: emptyValues(),
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      record
        ? {
            attendanceSessionId: record.fields.attendanceSessionId,
            studentId: record.fields.student.id,
            status: record.fields.present,
          }
        : emptyValues()
    )
  }, [form, open, record])

  async function submit(values: AttendanceRecordFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A duplicate (session, student) pair (409) and a student who is not
      // enrolled in the session's class (400) are messages, not field errors.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof AttendanceRecordFormValues, { message })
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
          <DialogTitle>{record ? 'Edit record' : 'Add record'}</DialogTitle>
          <DialogDescription>
            {record
              ? 'Update who attended this session.'
              : 'One record per student and session. The student must be enrolled in the session’s class.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className='grid gap-4' onSubmit={form.handleSubmit(submit)}>
            <FormField
              control={form.control}
              name='attendanceSessionId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Session</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a session' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {sessions.map((option) => (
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
            <FormField
              control={form.control}
              name='studentId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a student' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {students.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Only students enrolled in the session’s class for its term’s
                    academic year can be recorded.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='status'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendance</FormLabel>
                  <Select
                    value={field.value ? 'true' : 'false'}
                    onValueChange={(value) => field.onChange(value === 'true')}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value='true'>Present</SelectItem>
                      <SelectItem value='false'>Absent</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root?.message && (
              <p className='text-sm text-destructive'>
                {form.formState.errors.root.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving…' : 'Save record'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
