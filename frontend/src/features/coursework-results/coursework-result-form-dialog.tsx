import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type {
  CourseworkResult,
  CourseworkResultInput,
} from '@/api/coursework-results'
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
  courseworkResultSchema,
  type CourseworkResultFormValues,
} from './schema'

type Props = {
  open: boolean
  result: CourseworkResult | null
  students: Reference[]
  classCourses: Reference[]
  terms: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: CourseworkResultInput) => Promise<unknown>
}

/** Most coursework is set out of 100, so that is the pre-filled maximum. */
const emptyValues: CourseworkResultFormValues = {
  studentId: 0,
  classCourseId: 0,
  termId: 0,
  mark: 0,
  maxMark: 100,
}

export function CourseworkResultFormDialog({
  open,
  result,
  students,
  classCourses,
  terms,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<CourseworkResultFormValues>({
    resolver: zodResolver(courseworkResultSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      result
        ? {
            studentId: result.fields.student.id,
            classCourseId: result.fields.classCourseId,
            termId: result.fields.term.id,
            mark: result.fields.mark,
            maxMark: result.fields.maxMark,
          }
        : emptyValues
    )
  }, [form, open, result])

  async function submit(values: CourseworkResultFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // The duplicate (offering, term) result (409), the "mark must be between
      // zero and maxMark" rule (400) and a student who is not enrolled in the
      // offering's class (400) are messages, not field errors, so they land in
      // the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof CourseworkResultFormValues, { message })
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
            {result ? 'Edit coursework result' : 'Add coursework result'}
          </DialogTitle>
          <DialogDescription>
            {result
              ? 'Update this mark. Pass or fail is recalculated on save.'
              : 'One result per student, offering and term. Pass or fail is derived from the mark.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <FormField
              control={form.control}
              name='studentId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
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
                    Only a student enrolled in the offering's class year can be
                    marked.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='classCourseId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Offering</FormLabel>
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
                      {classCourses.map((option) => (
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
              name='termId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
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
                    One result per student per offering in a term.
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
