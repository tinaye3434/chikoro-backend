import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ROLE_NAMES } from '@/api/auth'
import { normalizeApiError } from '@/api/client'
import type { Role, RoleInput } from '@/api/roles'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { roleSchema, type RoleFormValues } from './schema'

type Props = {
  open: boolean
  role: Role | null
  onOpenChange: (open: boolean) => void
  onSubmit: (values: RoleInput) => Promise<unknown>
}

const emptyValues: RoleFormValues = { name: 'STUDENT' }

/**
 * Roles are reference data: the backend accepts only the four `RoleEnum` names,
 * so the form offers them as a picklist instead of a free-text field.
 */
export function RoleFormDialog({ open, role, onOpenChange, onSubmit }: Props) {
  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: emptyValues,
  })

  useEffect(() => {
    if (!open) return
    form.reset(
      role ? { name: role.fields.name as RoleFormValues['name'] } : emptyValues
    )
  }, [form, open, role])

  async function submit(values: RoleFormValues) {
    try {
      await onSubmit(values)
      onOpenChange(false)
    } catch (error) {
      // A duplicate name arrives as a 409 with a string message, so it lands in
      // the root slot rather than on a field.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof RoleFormValues, { message })
      }
      if (!Object.keys(normalized.fieldErrors).length) {
        form.setError('root', { message: normalized.message })
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{role ? 'Edit role' : 'Add role'}</DialogTitle>
          <DialogDescription>
            {role
              ? 'Rename the role. Only the canonical names are accepted.'
              : 'Add one of the canonical roles. Accounts can be moved onto it afterwards.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className='grid gap-4' onSubmit={form.handleSubmit(submit)}>
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a role' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ROLE_NAMES.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    The set is fixed by the API: {ROLE_NAMES.join(', ')}. A
                    duplicate name is rejected.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root?.message && (
              <p className='text-sm text-destructive'>
                {form.formState.errors.root.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type='submit' disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Saving…' : 'Save role'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
