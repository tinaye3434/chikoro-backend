import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { AcademicYear, AcademicYearInput } from '@/api/academic-years'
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
import { academicYearSchema, type AcademicYearFormValues } from './schema'

type Props = {
  open: boolean
  academicYear: AcademicYear | null
  schools: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: AcademicYearInput) => Promise<unknown>
}

/** A year may start or end in the future, so the calendar disables nothing. */
const allowAnyDate = () => false

const emptyValues: AcademicYearFormValues = {
  name: '',
  startDate: '',
  endDate: '',
  schoolId: 0,
}

export function AcademicYearFormDialog({
  open,
  academicYear,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<AcademicYearFormValues>({
    resolver: zodResolver(academicYearSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      academicYear
        ? {
            name: academicYear.fields.name,
            startDate: academicYear.fields.startDate,
            endDate: academicYear.fields.endDate,
            schoolId: academicYear.fields.school.id,
          }
        : emptyValues
    )
  }, [academicYear, form, open])

  async function submit(values: AcademicYearFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A duplicate name per school arrives as a 409 with a string message, so
      // it lands in the root slot rather than on a field.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof AcademicYearFormValues, { message })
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
            {academicYear ? 'Edit academic year' : 'Add academic year'}
          </DialogTitle>
          <DialogDescription>
            {academicYear
              ? 'Update the academic year record.'
              : 'Create an academic year. Terms are added from the Terms tab.'}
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
                    <Input {...field} placeholder='2026-2027' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='schoolId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>School</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a school' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {schools.map((option) => (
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
            <DateField
              control={form.control}
              name='startDate'
              label='Start date'
              placeholder='Select the start date'
            />
            <DateField
              control={form.control}
              name='endDate'
              label='End date'
              placeholder='Select the end date'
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save academic year'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type DateFieldProps = {
  control: ReturnType<typeof useForm<AcademicYearFormValues>>['control']
  name: 'startDate' | 'endDate'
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
