import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  AnnualExamResult,
  AnnualExamResultInput,
} from '@/api/annual-exam-results'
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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  annualExamResultSchema,
  type AnnualExamResultFormValues,
} from './schema'

type Props = {
  open: boolean
  result: AnnualExamResult | null
  enrollments: Reference[]
  courses: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: AnnualExamResultInput) => Promise<unknown>
}

/** Annual exams are usually set out of 100, so that is the pre-filled maximum. */
const emptyValues: AnnualExamResultFormValues = {
  studentEnrollmentId: 0,
  courseId: 0,
  mark: 0,
  maxMark: 100,
}

export function AnnualExamResultFormDialog({
  open,
  result,
  enrollments,
  courses,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<AnnualExamResultFormValues>({
    resolver: zodResolver(annualExamResultSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      result
        ? {
            studentEnrollmentId: result.fields.studentEnrollment.id,
            courseId: result.fields.course.id,
            mark: result.fields.mark,
            maxMark: result.fields.maxMark,
          }
        : emptyValues
    )
  }, [form, open, result])

  async function submit(values: AnnualExamResultFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // The duplicate annual result (409), the "mark must be between zero and
      // maxMark" rule (400) and a student who is not enrolled in the offering's
      // class (400) are messages, not field errors, so they land in the root
      // slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof AnnualExamResultFormValues, { message })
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
            {result ? 'Edit annual exam result' : 'Add annual exam result'}
          </DialogTitle>
          <DialogDescription>
            {result
              ? 'Update this mark. Pass or fail is recalculated on save.'
              : 'One result per student and offering, for the whole academic year. Pass or fail is derived from the mark.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <FormField
              control={form.control}
              name='studentEnrollmentId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Annual enrolment</FormLabel>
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
                      {enrollments.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Only a student enrolled in the offering's class can be
                    marked.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='courseId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Course</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select an offering' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {courses.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    One annual result per student per offering.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='mark'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mark</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0}
                      step='0.01'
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
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='maxMark'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Out of</FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min={0.01}
                      step='0.01'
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
                  <FormDescription>50 % or more passes.</FormDescription>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save result'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
