import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { Term, TermInput } from '@/api/terms'
import type { Reference } from '@/api/types'
import { calendarWindow, fromIsoDate, toIsoDate } from '@/lib/dates'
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
import { termSchema, type TermFormValues } from './schema'

type Props = {
  open: boolean
  term: Term | null
  academicYears: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: TermInput) => Promise<unknown>
}

/** Terms live in the past or the future, so the calendar disables nothing. */
const allowAnyDate = () => false

/** Ten years either way: a term follows its academic year into the future. */
const calendarRange = calendarWindow({ yearsForward: 10 })

const emptyValues: TermFormValues = {
  name: '',
  termNumber: 1,
  startDate: '',
  endDate: '',
  academicYearId: 0,
}

export function TermFormDialog({
  open,
  term,
  academicYears,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<TermFormValues>({
    resolver: zodResolver(termSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      term
        ? {
            name: term.fields.name,
            termNumber: term.fields.termNumber,
            startDate: term.fields.startDate,
            endDate: term.fields.endDate,
            academicYearId: term.fields.academicYear.id,
          }
        : emptyValues
    )
  }, [form, open, term])

  async function submit(values: TermFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // Dates outside the year (400) and a duplicate term number (409) are
      // messages, not field errors, so they land in the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof TermFormValues, { message })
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
          <DialogTitle>{term ? 'Edit term' : 'Add term'}</DialogTitle>
          <DialogDescription>
            {term
              ? 'Update the term record.'
              : 'Create a term inside an academic year. Its dates must fall within that year.'}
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
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder='Term 1' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='termNumber'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Term number</FormLabel>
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
                    Term numbers are unique inside one academic year.
                  </FormDescription>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save term'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type DateFieldProps = {
  control: ReturnType<typeof useForm<TermFormValues>>['control']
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
            {...calendarRange}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
