import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import { CURRENCIES, type Currency } from '@/api/currency'
import type { FeeStructure, FeeStructureInput } from '@/api/fee-structures'
import type { Reference } from '@/api/types'
import { CURRENCY_LABELS } from '@/lib/money'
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
import { feeStructureSchema, type FeeStructureFormValues } from './schema'

type Props = {
  open: boolean
  structure: FeeStructure | null
  schools: Reference[]
  feeTypes: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: FeeStructureInput) => Promise<unknown>
}

const emptyValues: FeeStructureFormValues = {
  schoolId: 0,
  feeTypeId: 0,
  amount: 0,
  currency: 'USD',
}

export function FeeStructureFormDialog({
  open,
  structure,
  schools,
  feeTypes,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<FeeStructureFormValues>({
    resolver: zodResolver(feeStructureSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      structure
        ? {
            schoolId: structure.fields.school.id,
            feeTypeId: structure.fields.feeType.id,
            amount: structure.fields.amount,
            currency: structure.fields.currency,
          }
        : emptyValues
    )
  }, [form, open, structure])

  async function submit(values: FeeStructureFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // The duplicate `(school, feeType, currency)` (409) and an unknown school
      // or fee type (404) are messages, not field errors, so they land in the
      // root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof FeeStructureFormValues, { message })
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
            {structure ? 'Edit fee structure' : 'Add fee structure'}
          </DialogTitle>
          <DialogDescription>
            {structure
              ? 'Update what this school is charged for the fee type.'
              : 'A school is charged one amount per fee type and currency.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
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
            <FormField
              control={form.control}
              name='feeTypeId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Fee type</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a fee type' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {feeTypes.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    One structure per school, fee type and currency.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='amount'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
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
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='currency'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as Currency)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a currency' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CURRENCIES.map((currency) => (
                        <SelectItem key={currency} value={currency}>
                          {CURRENCY_LABELS[currency]} ({currency})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save fee structure'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
