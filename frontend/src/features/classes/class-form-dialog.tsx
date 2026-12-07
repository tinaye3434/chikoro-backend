import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { SchoolClass, SchoolClassInput } from '@/api/school-classes'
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
import { classSchema, type ClassFormValues } from './schema'

type Props = {
  open: boolean
  schoolClass: SchoolClass | null
  schools: Reference[]
  programmes: Reference[]
  academicYears: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SchoolClassInput) => Promise<unknown>
}

const emptyValues: ClassFormValues = {
  name: '',
  schoolId: 0,
  programmeId: 0,
  startAcademicYearId: 0,
  endAcademicYearId: 0,
}

export function ClassFormDialog({
  open,
  schoolClass,
  schools,
  programmes,
  academicYears,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      schoolClass
        ? {
            name: schoolClass.fields.name,
            schoolId: schoolClass.fields.school.id,
            programmeId: schoolClass.fields.programme.id,
            startAcademicYearId: schoolClass.fields.startAcademicYear.id,
            endAcademicYearId: schoolClass.fields.endAcademicYear.id,
          }
        : emptyValues
    )
  }, [form, open, schoolClass])

  async function submit(values: ClassFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // Cross-school years and an end year before the start year are messages,
      // not field errors, so they land in the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof ClassFormValues, { message })
      }
      if (!Object.keys(normalized.fieldErrors).length) {
        form.setError('root', { message: normalized.message })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{schoolClass ? 'Edit class' : 'Add class'}</DialogTitle>
          <DialogDescription>
            {schoolClass
              ? 'Update the class record.'
              : 'Create a class. Its class years are added from the Class years tab.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder='BSCS Year 1' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <SelectField
              control={form.control}
              name='schoolId'
              label='School'
              placeholder='Select a school'
              options={schools}
            />
            <SelectField
              control={form.control}
              name='programmeId'
              label='Programme'
              placeholder='Select a programme'
              options={programmes}
            />
            <SelectField
              control={form.control}
              name='startAcademicYearId'
              label='Start academic year'
              placeholder='Select the start year'
              options={academicYears}
            />
            <SelectField
              control={form.control}
              name='endAcademicYearId'
              label='End academic year'
              placeholder='Select the end year'
              options={academicYears}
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save class'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type SelectFieldProps = {
  control: ReturnType<typeof useForm<ClassFormValues>>['control']
  name: 'schoolId' | 'programmeId' | 'startAcademicYearId' | 'endAcademicYearId'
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
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
