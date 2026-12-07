import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { Student, StudentInput } from '@/api/students'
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
import { Textarea } from '@/components/ui/textarea'
import { studentSchema, type StudentFormValues } from './schema'

type Props = {
  open: boolean
  student: Student | null
  schools: Reference[]
  users: Reference[]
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
  userId: 0,
}

export function StudentFormDialog({
  open,
  student,
  schools,
  users,
  onOpenChange,
  onSubmit,
}: Props) {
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
            schoolId: student.fields.school.id,
            userId: student.fields.user.id,
          }
        : emptyValues
    )
  }, [form, open, student])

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
              : 'Create a student record. The student number is generated automatically.'}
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
              name='userId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User account</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a user' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users.map((option) => (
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
