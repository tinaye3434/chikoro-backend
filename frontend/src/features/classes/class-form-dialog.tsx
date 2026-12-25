import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { SchoolClass, SchoolClassInput } from '@/api/school-classes'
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
import { useOwnSchool } from '@/features/auth/queries'
import { classSchema, type ClassFormValues } from './schema'

type Props = {
  open: boolean
  schoolClass: SchoolClass | null
  schools: Reference[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SchoolClassInput) => Promise<unknown>
}
const emptyValues: ClassFormValues = {
  name: '',
  schoolId: 0,
}

export function ClassFormDialog({
  open,
  schoolClass,
  schools,
  onOpenChange,
  onSubmit,
}: Props) {
  // A school office writes its own campus (D19): the server takes the school from the session, so the
  // field is a read-only line for that office and a picker only for an office without a campus.
  const ownSchool = useOwnSchool()
  const form = useForm<ClassFormValues>({
    resolver: zodResolver(classSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      schoolClass
        ? {
            name: schoolClass.fields.name,
            schoolId: ownSchool?.id ?? schoolClass.fields.school.id,
          }
        : { ...emptyValues, schoolId: ownSchool?.id ?? 0 }
    )
  }, [form, open, ownSchool, schoolClass])

  async function submit(values: ClassFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof ClassFormValues, { message })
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
          <DialogTitle>{schoolClass ? 'Edit class' : 'Add class'}</DialogTitle>
          <DialogDescription>
            {schoolClass
              ? 'Update the class record.'
              : 'Create a reusable class for a school.'}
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
                    <Input {...field} placeholder='BSCS Year 1' />
                  </FormControl>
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save class'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
