import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { ClassCourse, ClassCourseInput } from '@/api/class-courses'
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
import { classCourseSchema, type ClassCourseFormValues } from './schema'

type Props = {
  open: boolean
  offering: ClassCourse | null
  classes: Reference[]
  courses: Reference[]
  lecturers: Reference[]
  terms: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: ClassCourseInput) => Promise<unknown>
}

const emptyValues: ClassCourseFormValues = {
  schoolClassId: 0,
  courseId: 0,
  lecturerId: 0,
  termId: 0,
}

export function ClassCourseFormDialog({
  open,
  offering,
  classes,
  courses,
  lecturers,
  terms,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<ClassCourseFormValues>({
    resolver: zodResolver(classCourseSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      offering
        ? {
            schoolClassId: offering.fields.schoolClass.id,
            courseId: offering.fields.course.id,
            lecturerId: offering.fields.lecturer.id,
            termId: offering.fields.term.id,
          }
        : emptyValues
    )
  }, [form, offering, open])

  async function submit(values: ClassCourseFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A repeated course in the class (409) and a lecturer from another
      // school (400) are messages, not field errors, so they land in the root.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof ClassCourseFormValues, { message })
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
            {offering ? 'Edit offering' : 'Add offering'}
          </DialogTitle>
          <DialogDescription>
            {offering
              ? 'Update the teaching assignment.'
              : 'Assign a course to a class and pick the lecturer who teaches it.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className='grid gap-4' onSubmit={form.handleSubmit(submit)}>
            <SelectField
              control={form.control}
              name='schoolClassId'
              label='Class'
              placeholder='Select a class'
              options={classes}
              description='One offering per class, term, and course.'
            />
            <SelectField
              control={form.control}
              name='termId'
              label='Term'
              placeholder='Select a term'
              options={terms}
            />
            <SelectField
              control={form.control}
              name='courseId'
              label='Course'
              placeholder='Select a course'
              options={courses}
            />
            <SelectField
              control={form.control}
              name='lecturerId'
              label='Lecturer'
              placeholder='Select a lecturer'
              options={lecturers}
              description='The lecturer must belong to the same school as the class.'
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save offering'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type SelectFieldProps = {
  control: ReturnType<typeof useForm<ClassCourseFormValues>>['control']
  name: 'schoolClassId' | 'courseId' | 'lecturerId' | 'termId'
  label: string
  placeholder: string
  options: Reference[]
  description?: string
}

function SelectField({
  control,
  name,
  label,
  placeholder,
  options,
  description,
}: SelectFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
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
          {description ? (
            <FormDescription>{description}</FormDescription>
          ) : null}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
