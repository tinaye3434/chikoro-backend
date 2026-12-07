import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type {
  ClassAcademicYear,
  ClassAcademicYearInput,
} from '@/api/class-academic-years'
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
import { classYearSchema, type ClassYearFormValues } from './schema'

type Props = {
  open: boolean
  classYear: ClassAcademicYear | null
  schoolClasses: Reference[]
  academicYears: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ClassAcademicYearInput) => Promise<unknown>
}

const emptyValues: ClassYearFormValues = {
  studyYear: 1,
  schoolClassId: 0,
  academicYearId: 0,
}

export function ClassYearFormDialog({
  open,
  classYear,
  schoolClasses,
  academicYears,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<ClassYearFormValues>({
    resolver: zodResolver(classYearSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      classYear
        ? {
            studyYear: classYear.fields.studyYear,
            schoolClassId: classYear.fields.schoolClass.id,
            academicYearId: classYear.fields.academicYear.id,
          }
        : emptyValues
    )
  }, [classYear, form, open])

  async function submit(values: ClassYearFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // "Study year exceeds programme duration", "Academic year is outside class
      // duration" (400) and the duplicate link (409) are messages, not field
      // errors, so they land in the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof ClassYearFormValues, { message })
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
            {classYear ? 'Edit class year' : 'Add class year'}
          </DialogTitle>
          <DialogDescription>
            {classYear
              ? 'Update the class year record.'
              : 'Link a class to one academic year. Offerings and enrolments hang off this row.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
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
                    Which year of the programme this class is in. It cannot
                    exceed the programme duration.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='schoolClassId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Class</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a class' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {schoolClasses.map((option) => (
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
              name='academicYearId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Academic year</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select an academic year' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {academicYears.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The year must fall inside the class duration.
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save class year'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
