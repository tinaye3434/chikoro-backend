import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import {
  STAFF_GENDERS,
  STAFF_TYPES,
  STAFF_TYPE_LABELS,
  type Staff,
  type StaffGender,
  type StaffInput,
} from '@/api/staff'
import type { Reference } from '@/api/types'
import { PERSON_INITIAL_PASSWORD } from '@/api/users'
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
import { useOwnSchool } from '@/features/auth/queries'
import { staffSchema, type StaffFormValues } from './schema'

type Props = {
  open: boolean
  staff: Staff | null
  schools: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: StaffInput) => Promise<unknown>
}

/** Radix forbids an empty `SelectItem` value, so "no gender" needs a sentinel. */
const NO_GENDER = 'none'

const emptyValues: StaffFormValues = {
  firstName: '',
  lastName: '',
  gender: null,
  email: '',
  phoneNumber: '',
  type: 'LECTURER',
  schoolId: 0,
}

export function StaffFormDialog({
  open,
  staff,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
  // A school office writes its own campus (D19): the server takes the school from the session, so the
  // field is a read-only line for that office and a picker only for an office without a campus.
  const ownSchool = useOwnSchool()
  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      staff
        ? {
            firstName: staff.fields.firstName,
            lastName: staff.fields.lastName,
            gender: staff.fields.gender,
            email: staff.fields.email,
            phoneNumber: staff.fields.phoneNumber ?? '',
            type: staff.fields.type,
            schoolId: ownSchool?.id ?? staff.fields.school.id,
          }
        : { ...emptyValues, schoolId: ownSchool?.id ?? 0 }
    )
  }, [form, ownSchool, staff, open])

  async function submit(values: StaffFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof StaffFormValues, { message })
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
          <DialogTitle>
            {staff ? 'Edit staff member' : 'Add staff member'}
          </DialogTitle>
          <DialogDescription>
            {staff
              ? 'Update the staff record.'
              : 'Create a staff record. The sign-in account is created automatically.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <TextField
              control={form.control}
              name='firstName'
              label='First name'
            />
            <TextField
              control={form.control}
              name='lastName'
              label='Last name'
            />
            <TextField
              control={form.control}
              name='email'
              label='Email'
              type='email'
            />
            <TextField
              control={form.control}
              name='phoneNumber'
              label='Phone number'
            />
            <FormField
              control={form.control}
              name='gender'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <Select
                    value={field.value ?? NO_GENDER}
                    onValueChange={(value) =>
                      field.onChange(
                        value === NO_GENDER ? null : (value as StaffGender)
                      )
                    }
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a gender' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_GENDER}>Not specified</SelectItem>
                      {STAFF_GENDERS.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender === 'M' ? 'Male' : 'Female'}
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
              name='type'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a staff type' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {STAFF_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {STAFF_TYPE_LABELS[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Only a Lecturer may be assigned to a class course.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='schoolId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>School</FormLabel>
                  {ownSchool ? (
                    <>
                      <p className='py-2 text-sm font-medium'>
                        {ownSchool.label}
                      </p>
                      <FormDescription>
                        Your office writes its own campus.
                      </FormDescription>
                    </>
                  ) : (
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
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            {staff ? (
              <p className='text-sm text-muted-foreground sm:col-span-2'>
                Signs in as{' '}
                <span className='font-medium'>{staff.fields.user.label}</span>.
                Reset the password from Users &amp; roles.
              </p>
            ) : (
              <p className='text-sm text-muted-foreground sm:col-span-2'>
                The sign-in account is created with the staff member: first
                initial + surname (e.g. <code>jsmith</code>) and the initial
                password <code>{PERSON_INITIAL_PASSWORD}</code>, reset from
                Users &amp; roles when the person picks their own.
              </p>
            )}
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save staff member'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type TextFieldProps = {
  control: ReturnType<typeof useForm<StaffFormValues>>['control']
  name: 'firstName' | 'lastName' | 'email' | 'phoneNumber'
  label: string
  type?: string
}

function TextField({ control, name, label, type }: TextFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input type={type} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
