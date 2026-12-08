import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  AttendanceSession,
  AttendanceSessionInput,
} from '@/api/attendance-sessions'
import { normalizeApiError } from '@/api/client'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DatePicker } from '@/components/date-picker'
import {
  attendanceSessionSchema,
  type AttendanceSessionFormValues,
} from './schema'

type Props = {
  open: boolean
  session: AttendanceSession | null
  classCourses: Reference[]
  terms: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: AttendanceSessionInput) => Promise<unknown>
}

/** A session may be planned ahead, so the calendar disables nothing. */
const allowAnyDate = () => false

/** A new session defaults to today, like an enrollment row does. */
function emptyValues(): AttendanceSessionFormValues {
  return {
    classCourseId: 0,
    termId: 0,
    sessionDate: toIsoDate(new Date()),
  }
}

export function AttendanceSessionFormDialog({
  open,
  session,
  classCourses,
  terms,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<AttendanceSessionFormValues>({
    resolver: zodResolver(attendanceSessionSchema),
    defaultValues: emptyValues(),
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      session
        ? {
            classCourseId: session.fields.classCourse.id,
            termId: session.fields.term.id,
            sessionDate: session.fields.sessionDate,
          }
        : emptyValues()
    )
  }, [form, open, session])

  async function submit(values: AttendanceSessionFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // "Session date must be within term" and "Term and class course must
      // belong to the same academic year" are messages, not field errors.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof AttendanceSessionFormValues, { message })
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
          <DialogTitle>{session ? 'Edit session' : 'Add session'}</DialogTitle>
          <DialogDescription>
            {session
              ? 'Update the offering, term or date of this session.'
              : 'One session is one date of one offering. The date must fall inside the chosen term.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className='grid gap-4' onSubmit={form.handleSubmit(submit)}>
            <FormField
              control={form.control}
              name='classCourseId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Offering</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a class course' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {classCourses.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The course that is taught to a class in one academic year.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='termId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Term</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a term' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {terms.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The term must belong to the same academic year as the
                    offering.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='sessionDate'
              render={({ field }) => (
                <FormItem className='flex flex-col'>
                  <FormLabel>Date</FormLabel>
                  <DatePicker
                    selected={fromIsoDate(field.value)}
                    onSelect={(date) =>
                      field.onChange(date ? toIsoDate(date) : '')
                    }
                    placeholder='Select the session date'
                    disabled={allowAnyDate}
                  />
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save session'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
