import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { normalizeApiError } from '@/api/client'
import type { User } from '@/api/users'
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
import { PasswordInput } from '@/components/password-input'
import { resetPasswordSchema, type ResetPasswordFormValues } from './schema'

type Props = {
  /** The account whose password is being replaced; `null` closes the dialog. */
  user: User | null
  pending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (user: User, password: string) => Promise<unknown>
}

/**
 * `POST /api/users/{id}/password` is a separate mutation from the CRUD save
 * (decision: a reset also invalidates that account's sessions), so it gets its
 * own dialog instead of a field on the edit form.
 */
export function ResetPasswordDialog({
  user,
  pending,
  onOpenChange,
  onSubmit,
}: Props) {
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
  })

  useEffect(() => {
    if (user) form.reset({ password: '' })
  }, [form, user])

  async function submit(values: ResetPasswordFormValues) {
    if (!user) return
    try {
      await onSubmit(user, values.password)
    } catch (error) {
      const normalized = normalizeApiError(error)
      form.setError('root', { message: normalized.message })
    }
  }

  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Reset password</DialogTitle>
          <DialogDescription>
            Set a new password for {user?.fields.username}. The account is
            signed out everywhere and must sign in again.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form className='grid gap-4' onSubmit={form.handleSubmit(submit)}>
            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <PasswordInput {...field} autoComplete='new-password' />
                  </FormControl>
                  <FormDescription>
                    At least 8 characters. It is stored as a hash.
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
              <Button type='submit' disabled={pending}>
                {pending ? 'Resetting…' : 'Reset password'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
