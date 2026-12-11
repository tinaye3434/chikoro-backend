import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ROLE_LABELS, ROLE_NAMES, type RoleName } from '@/api/auth'
import { normalizeApiError } from '@/api/client'
import type { Reference } from '@/api/types'
import type { User, UserInput } from '@/api/users'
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
import { PasswordInput } from '@/components/password-input'
import { userSchema, type UserFormValues } from './schema'

type Props = {
  open: boolean
  user: User | null
  /** The role catalogue (`listRoleOptions()`), labelled with its enum name. */
  roles: Reference[]
  /**
   * `AuthUserResponse.provisionableRoles` (`RoleEnum.provisionableRoles()`). A
   * user is delegated (decision D14), so the dialog offers only the roles this
   * session may hand out: a school administrator never sees `SUPER_ADMIN`, and a
   * zonal one never sees the national or the super. The server refuses the rest
   * with `403` anyway.
   */
  provisionableRoles: readonly RoleName[]
  onOpenChange: (open: boolean) => void
  onSubmit: (values: UserInput) => Promise<unknown>
}

const emptyValues: UserFormValues = {
  username: '',
  roleId: 0,
  password: '',
}

/** `listRoleOptions()` labels a role with its enum name, which *is* its `RoleName`. */
function roleLabel(option: Reference) {
  const name = ROLE_NAMES.find((candidate) => candidate === option.label)
  return name ? ROLE_LABELS[name] : option.label
}

export function UserFormDialog({
  open,
  user,
  roles,
  provisionableRoles,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: emptyValues,
  })

  const choices = roles.filter((option) =>
    provisionableRoles.some((name) => name === option.label)
  )

  useEffect(() => {
    if (!open) return
    form.reset(
      user
        ? {
            username: user.fields.username,
            // The row already carries the role reference, so no lookup is needed.
            roleId: user.fields.role.id,
            password: '',
          }
        : emptyValues
    )
  }, [form, open, user])

  async function submit(values: UserFormValues) {
    // The server requires a password on create and keeps the stored hash when it
    // is blank on update, so only the create path needs a value here.
    if (!user && !values.password) {
      form.setError('password', {
        message: 'Password is required for a new account',
      })
      return
    }

    try {
      await onSubmit({
        username: values.username,
        roleId: values.roleId,
        password: values.password || undefined,
      })
      onOpenChange(false)
    } catch (error) {
      // A duplicate `username` arrives as a 409 with a string message, so it
      // lands in the root slot rather than on a field.
      const normalized = normalizeApiError(error)
      for (const [field, message] of Object.entries(normalized.fieldErrors)) {
        if (field in values)
          form.setError(field as keyof UserFormValues, { message })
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
          <DialogTitle>{user ? 'Edit user' : 'Add user'}</DialogTitle>
          <DialogDescription>
            {user
              ? 'Update the account. Changing the role signs that user out.'
              : 'Create an account. The password is stored as a hash and never returned.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            className='grid gap-4 sm:grid-cols-2'
            onSubmit={form.handleSubmit(submit)}
          >
            <FormField
              control={form.control}
              name='username'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} autoComplete='username' />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='roleId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select
                    value={field.value ? String(field.value) : ''}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder='Select a role' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {choices.map((option) => (
                        <SelectItem key={option.id} value={String(option.id)}>
                          {roleLabel(option)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Only the roles this account may provision are listed.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} autoComplete='new-password' />
                  </FormControl>
                  <FormDescription>
                    {user
                      ? 'Leave blank to keep the current password.'
                      : 'At least 8 characters.'}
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
                {form.formState.isSubmitting ? 'Saving…' : 'Save user'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
