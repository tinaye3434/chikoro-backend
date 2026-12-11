import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { normalizeApiError } from '@/api/client'
import { listZoneOptions } from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import { SCHOOL_STATUSES, type School, type SchoolInput } from '@/api/schools'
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
import { Textarea } from '@/components/ui/textarea'
import { useCurrentUser } from '@/features/auth/queries'
import {
  SCHOOL_STATUS_LABELS,
  schoolSchema,
  type SchoolFormValues,
} from './schema'

type Props = {
  open: boolean
  school: School | null
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SchoolInput) => Promise<unknown>
}

const emptyValues: SchoolFormValues = {
  name: '',
  email: '',
  phoneNumber: '',
  address: '',
  status: 'ACTIVE',
  zoneId: null,
}

/** Radix `Select` has no empty-string item, so "no zone" travels as this sentinel. */
const NO_ZONE = 'none'

export function SchoolFormDialog({
  open,
  school,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<SchoolFormValues>({
    resolver: zodResolver(schoolSchema),
    defaultValues: emptyValues,
  })

  const zoneOptionsQuery = useQuery({
    queryKey: queryKeys.zoneOptions,
    queryFn: listZoneOptions,
  })
  const zoneOptions = zoneOptionsQuery.data ?? []

  // A zonal administrator's own zone wins on the server (`SchoolService.resolveZone`), so a
  // new school starts there instead of asking a question the caller cannot answer.
  const { data: currentUser } = useCurrentUser()
  const ownZoneId = currentUser?.zone?.id ?? null

  useEffect(() => {
    if (!open) return
    if (school) {
      form.reset({
        name: school.fields.name,
        email: school.fields.email ?? '',
        phoneNumber: school.fields.phoneNumber ?? '',
        address: school.fields.address ?? '',
        status: school.fields.status,
        zoneId: school.fields.zone?.id ?? null,
      })
      return
    }
    form.reset({ ...emptyValues, zoneId: ownZoneId })
  }, [form, open, ownZoneId, school])

  async function submit(values: SchoolFormValues) {
    try {
      // A new school is created `ACTIVE` server-side, so the create form never sends a status
      // and an edit keeps the one it shows.
      await onSubmit(school ? values : { ...values, status: undefined })
      onOpenChange(false)
    } catch (error) {
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof SchoolFormValues, { message })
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
          <DialogTitle>{school ? 'Edit school' : 'Add school'}</DialogTitle>
          <DialogDescription>
            {school
              ? 'Update the school record.'
              : 'Create a school. It becomes selectable in every module that references a school.'}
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
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type='email' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='phoneNumber'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone number</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='zoneId'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Zone</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : NO_ZONE}
                    onValueChange={(value) =>
                      field.onChange(value === NO_ZONE ? null : Number(value))
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a zone' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_ZONE}>No zone</SelectItem>
                      {zoneOptions.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The zonal office that supervises this school. A zonal
                    administrator always creates schools in its own zone, and an
                    existing school keeps its zone when none is picked.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* A new school is created `ACTIVE`, so status is an edit-only question. */}
            {school && (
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
                        {SCHOOL_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {SCHOOL_STATUS_LABELS[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name='address'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save school'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
