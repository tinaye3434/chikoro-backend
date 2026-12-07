import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { Lecturer, LecturerGender, LecturerInput } from '@/api/lecturers'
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
import { lecturerSchema, type LecturerFormValues } from './schema'

type Props = {
  open: boolean
  lecturer: Lecturer | null
  users: Reference[]
  schools: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: LecturerInput) => Promise<unknown>
}

/** Radix forbids an empty `SelectItem` value, so "no gender" needs a sentinel. */
const NO_GENDER = 'none'

const emptyValues: LecturerFormValues = {
  firstName: '',
  lastName: '',
  gender: null,
  email: '',
  phoneNumber: '',
  userId: 0,
  schoolId: 0,
}

export function LecturerFormDialog({
  open,
  lecturer,
  users,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<LecturerFormValues>({
    resolver: zodResolver(lecturerSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      lecturer
        ? {
            firstName: lecturer.fields.firstName,
            lastName: lecturer.fields.lastName,
            gender: lecturer.fields.gender,
            email: lecturer.fields.email,
            phoneNumber: lecturer.fields.phoneNumber ?? '',
            userId: lecturer.fields.user.id,
            schoolId: lecturer.fields.school.id,
          }
        : emptyValues
    )
  }, [form, lecturer, open])

  async function submit(values: LecturerFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // "User already belongs to a lecturer" (409) is a message, not a field
      // error, so it lands in the root slot.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof LecturerFormValues, { message })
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
            {lecturer ? 'Edit lecturer' : 'Add lecturer'}
          </DialogTitle>
          <DialogDescription>
            {lecturer
              ? 'Update the lecturer record.'
              : 'Create a lecturer record. One user account can back at most one lecturer.'}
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
                        value === NO_GENDER ? null : (value as LecturerGender)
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
                      <SelectItem value='M'>Male</SelectItem>
                      <SelectItem value='F'>Female</SelectItem>
                    </SelectContent>
                  </Select>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save lecturer'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type TextFieldProps = {
  control: ReturnType<typeof useForm<LecturerFormValues>>['control']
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
  control: ReturnType<typeof useForm<LecturerFormValues>>['control']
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
