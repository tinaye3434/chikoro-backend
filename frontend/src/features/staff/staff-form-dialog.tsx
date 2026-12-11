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
import { staffSchema, type StaffFormValues } from './schema'

type Props = {
  open: boolean
  staff: Staff | null
  users: Reference[]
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
  userId: 0,
  schoolId: 0,
}

export function StaffFormDialog({
  open,
  staff,
  users,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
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
            userId: staff.fields.user.id,
            schoolId: staff.fields.school.id,
          }
        : emptyValues
    )
  }, [form, staff, open])

  async function submit(values: StaffFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // "User already belongs to a staff member" (409) is a message, not a field
      // error, so it lands in the root slot.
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
              : 'Create a staff record. One user account can back at most one staff member.'}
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
            <SelectField
              control={form.control}
              name='schoolId'
              label='School'
              placeholder='Select a school'
              options={schools}
            />
            <SelectField
              control={form.control}
              name='userId'
              label='User account'
              placeholder='Select a user'
              options={users}
              className='sm:col-span-2'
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

type SelectFieldProps = {
  control: ReturnType<typeof useForm<StaffFormValues>>['control']
  name: 'userId' | 'schoolId'
  label: string
  placeholder: string
  options: Reference[]
  className?: string
}

function SelectField({
  control,
  name,
  label,
  placeholder,
  options,
  className,
}: SelectFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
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
