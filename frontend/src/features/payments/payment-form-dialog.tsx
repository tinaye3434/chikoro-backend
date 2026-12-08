import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { InvoiceOption } from '@/api/invoices'
import { PAYMENT_STATUSES } from '@/api/payment-status'
import type { Payment, PaymentInput } from '@/api/payments'
import { formatMoney } from '@/lib/money'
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
  PAYMENT_STATUS_LABELS,
  paymentSchema,
  type PaymentFormValues,
} from './schema'

type Props = {
  open: boolean
  payment: Payment | null
  invoices: InvoiceOption[]
  /** Pre-selects an invoice when the page was opened from one (`?invoiceId=`). */
  defaultInvoiceId?: number
  onOpenChange: (open: boolean) => void
  onSubmit: (values: PaymentInput) => Promise<unknown>
}

const EMPTY_VALUES: PaymentFormValues = {
  invoiceId: 0,
  amount: 0,
  receiptNumber: '',
  status: 'COMPLETED',
}

export function PaymentFormDialog({
  open,
  payment,
  invoices,
  defaultInvoiceId,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { ...EMPTY_VALUES, invoiceId: defaultInvoiceId ?? 0 },
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      payment
        ? {
            invoiceId: payment.fields.invoiceId,
            amount: payment.fields.amount,
            receiptNumber: payment.fields.receiptNumber,
            status: payment.fields.status,
          }
        : { ...EMPTY_VALUES, invoiceId: defaultInvoiceId ?? 0 }
    )
  }, [defaultInvoiceId, form, open, payment])

  // The selected invoice brings its outstanding balance and its currency along,
  // which is what the hint under the amount field shows. Nothing is sent from it:
  // `school` and `currency` are read off the invoice by `PaymentService`.
  const selectedInvoiceId = form.watch('invoiceId')
  const selectedInvoice = invoices.find(
    (invoice) => invoice.id === selectedInvoiceId
  )

  async function submit(values: PaymentFormValues) {
    try {
      await onSubmit({
        invoiceId: values.invoiceId,
        amount: values.amount,
        receiptNumber: values.receiptNumber,
        status: values.status,
      })
      onOpenChange(false)
    } catch (error) {
      // "Completed payments cannot exceed invoice total" (400), the duplicate
      // receipt (409) and an unknown invoice (404) are messages, not field
      // errors, so they land in the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof PaymentFormValues, { message })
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
          <DialogTitle>{payment ? 'Edit payment' : 'Add payment'}</DialogTitle>
          <DialogDescription>
            {payment
              ? 'Changing the invoice or the amount recalculates both invoices and their status.'
              : 'Only a completed payment reduces the balance; the invoice is recalculated by the server.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <FormField
              control={form.control}
              name='invoiceId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Invoice</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select an invoice' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {invoices.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The school and the currency are taken from the invoice.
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
                  {selectedInvoice ? (
                    <FormDescription>
                      Outstanding ·{' '}
                      {formatMoney(
                        selectedInvoice.balance,
                        selectedInvoice.currency
                      )}
                    </FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='status'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a status' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PAYMENT_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {PAYMENT_STATUS_LABELS[status]}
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
              name='receiptNumber'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Receipt number</FormLabel>
                  <FormControl>
                    <Input
                      placeholder='RCT-XXXXXXXX'
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={field.onChange}
                    />
                  </FormControl>
                  <FormDescription>
                    {payment
                      ? 'Clearing it keeps the stored receipt.'
                      : 'Leave blank to have one generated.'}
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save payment'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
