import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { Student, StudentInput } from '@/api/students'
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
import { Textarea } from '@/components/ui/textarea'
import { useOwnSchool } from '@/features/auth/queries'
import { studentSchema, type StudentFormValues } from './schema'

type Props = {
  open: boolean
  student: Student | null
  schools: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: StudentInput) => Promise<unknown>
}

const emptyValues: StudentFormValues = {
  firstName: '',
  surname: '',
  email: '',
  address: '',
  phoneNumber: '',
  schoolId: 0,
}

export function StudentFormDialog({
  open,
  student,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
  // A school office writes its own campus (D19): the server takes the school from the session, so the
  // field is a read-only line for that office and a picker only for an office without a campus.
  const ownSchool = useOwnSchool()
  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      student
        ? {
            firstName: student.fields.firstName,
            surname: student.fields.surname,
            email: student.fields.email,
            address: student.fields.address ?? '',
            phoneNumber: student.fields.phoneNumber ?? '',
            schoolId: ownSchool?.id ?? student.fields.school.id,
          }
        : { ...emptyValues, schoolId: ownSchool?.id ?? 0 }
    )
  }, [form, open, ownSchool, student])

  async function submit(values: StudentFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof StudentFormValues, { message })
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
          <DialogTitle>{student ? 'Edit student' : 'Add student'}</DialogTitle>
          <DialogDescription>
            {student
              ? 'Update the student record.'
              : 'Create a student record. The student number and the sign-in account are created automatically.'}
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
            <TextField control={form.control} name='surname' label='Surname' />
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
            {student ? (
              <p className='text-sm text-muted-foreground sm:col-span-2'>
                Signs in as{' '}
                <span className='font-medium'>{student.fields.user.label}</span>
                . Reset the password from Users &amp; roles.
              </p>
            ) : (
              <p className='text-sm text-muted-foreground sm:col-span-2'>
                The sign-in account is created with the student: first initial +
                surname (e.g. <code>jsmith</code>) and the initial password{' '}
                <code>{PERSON_INITIAL_PASSWORD}</code>, reset from Users &amp;
                roles when the student picks their own.
              </p>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save student'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

type TextFieldProps = {
  control: ReturnType<typeof useForm<StudentFormValues>>['control']
  name: 'firstName' | 'surname' | 'email' | 'phoneNumber'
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
