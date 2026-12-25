import { useEffect } from 'react'
import { useFieldArray, useForm, type FieldPath } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Trash2 } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import { CURRENCIES, type Currency } from '@/api/currency'
import type { Invoice, InvoiceInput } from '@/api/invoices'
import type { Reference } from '@/api/types'
import { CURRENCY_LABELS, formatMoney } from '@/lib/money'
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
  invoiceLineTotal,
  invoiceSchema,
  invoiceTotal,
  type InvoiceFormValues,
} from './schema'

type Props = {
  open: boolean
  invoice: Invoice | null
  students: Reference[]
  terms: Reference[]
  feeTypes: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: InvoiceInput) => Promise<unknown>
}

/**
 * A new invoice starts with one blank line: `items` is `@NotEmpty`, so an empty
 * array is only ever a state the user can create by removing every row — and the
 * schema then says so instead of the save button failing silently.
 */
const emptyValues: InvoiceFormValues = {
  studentId: 0,
  termId: 0,
  currency: 'USD',
  items: [{ feeTypeId: 0, quantity: 1, amount: 0 }],
}

/**
 * Bean validation indexes list entries as `items[0].amount`; react-hook-form
 * addresses the same value as `items.0.amount`.
 */
function toFormPath(field: string): string {
  return field.replace(/\[(\d+)\]/g, '.$1')
}

export function InvoiceFormDialog({
  open,
  invoice,
  students,
  terms,
  feeTypes,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: emptyValues,
  })
  const { fields, append, remove } = useFieldArray({
    name: 'items',
    control: form.control,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      invoice
        ? {
            studentId: invoice.student.id,
            termId: invoice.term.id,
            currency: invoice.currency,
            items: invoice.items.map((item) => ({
              feeTypeId: item.feeType.id,
              amount: item.unitPrice,
              quantity: item.quantity,
            })),
          }
        : emptyValues
    )
  }, [form, invoice, open])

  const watchedItems = form.watch('items')
  const watchedCurrency = form.watch('currency')
  const total = invoiceTotal(watchedItems)
  const alreadyPaid = invoice?.amountPaid ?? 0

  async function submit(values: InvoiceFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A duplicate is impossible here, so the remaining failures are messages:
      // a total below the completed payments and a locked currency (400), and an
      // unknown student, term or fee type (404). Bean validation, by contrast,
      // comes back per field.
      const normalized = normalizeApiError(error)
      const fieldErrors = Object.entries(normalized.fieldErrors)
      for (const [field, message] of fieldErrors) {
        form.setError(toFormPath(field) as FieldPath<InvoiceFormValues>, {
          message,
        })
      }
      if (!fieldErrors.length) {
        form.setError('root', { message: normalized.message })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{invoice ? 'Edit invoice' : 'Add invoice'}</DialogTitle>
          <DialogDescription>
            {invoice
              ? `Saving replaces the line items of ${invoice.invoiceNumber}.`
              : 'A student is billed per term, one line per fee type.'}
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
                <FormItem>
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
                    The term must belong to the student&rsquo;s school.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='currency'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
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
                  {alreadyPaid > 0 && invoice ? (
                    <FormDescription>
                      Locked by the {formatMoney(alreadyPaid, invoice.currency)}{' '}
                      already paid: the server refuses a currency change.
                    </FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className='space-y-3 sm:col-span-2'>
              <div className='flex items-center justify-between'>
                <div>
                  <h3 className='text-sm font-medium'>Line items</h3>
                  <p className='text-xs text-muted-foreground'>
                    One line per fee type. Quantity × unit price gives the line
                    total.
                  </p>
                </div>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() =>
                    append({ feeTypeId: 0, quantity: 1, amount: 0 })
                  }
                >
                  <Plus />
                  Add line item
                </Button>
              </div>
              <div className='space-y-3'>
                {fields.map((item, index) => (
                  <div
                    key={item.id}
                    className='grid gap-3 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]'
                  >
                    <FormField
                      control={form.control}
                      name={`items.${index}.feeTypeId`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='sr-only'>Fee type</FormLabel>
                          <Select
                            value={field.value ? String(field.value) : ''}
                            onValueChange={(value) =>
                              field.onChange(Number(value))
                            }
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder='Select a fee type' />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {feeTypes.map((option) => (
                                <SelectItem
                                  key={option.id}
                                  value={String(option.id)}
                                >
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
                      name={`items.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='sr-only'>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              min={1}
                              max={2147483647}
                              step={1}
                              aria-label={`Quantity of line ${index + 1}`}
                              name={field.name}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              value={field.value ?? ''}
                              onChange={(event) => {
                                const raw = event.target.value
                                field.onChange(
                                  raw === '' ? undefined : Number(raw)
                                )
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`items.${index}.amount`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className='sr-only'>Unit price</FormLabel>
                          <FormControl>
                            <Input
                              type='number'
                              min={0.01}
                              step='0.01'
                              aria-label={`Unit price of line ${index + 1}`}
                              name={field.name}
                              ref={field.ref}
                              onBlur={field.onBlur}
                              value={field.value ? field.value : ''}
                              onChange={(event) => {
                                const raw = event.target.value
                                field.onChange(
                                  raw === '' ? undefined : Number(raw)
                                )
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                          <p className='text-xs text-muted-foreground'>
                            Line total{' '}
                            {formatMoney(
                              invoiceLineTotal(
                                watchedItems[index]?.amount,
                                watchedItems[index]?.quantity ?? 1
                              ),
                              watchedCurrency
                            )}
                          </p>
                        </FormItem>
                      )}
                    />
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      aria-label={`Remove line item ${index + 1}`}
                      onClick={() => remove(index)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>
              {form.formState.errors.items?.message && (
                <p className='text-sm text-destructive'>
                  {form.formState.errors.items.message}
                </p>
              )}
            </div>

            <div className='flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 sm:col-span-2'>
              <div>
                <p className='text-sm font-medium'>Invoice total</p>
                {invoice ? (
                  <p className='text-xs text-muted-foreground'>
                    Recorded:{' '}
                    {formatMoney(invoice.totalAmount, invoice.currency)} ·{' '}
                    {formatMoney(invoice.amountPaid, invoice.currency)} paid
                  </p>
                ) : (
                  <p className='text-xs text-muted-foreground'>
                    Derived by the server from the lines above.
                  </p>
                )}
              </div>
              <span className='text-sm font-semibold tabular-nums'>
                {formatMoney(total, watchedCurrency)}
              </span>
            </div>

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
                {form.formState.isSubmitting ? 'Saving…' : 'Save invoice'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
