import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { GraduationCap } from 'lucide-react'
import { signIn } from '@/api/auth'
import { normalizeApiError } from '@/api/client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'
import { currentUserQueryOptions } from './queries'
import { signInSchema, type SignInValues } from './schema'

type Props = {
  /** `parseSignInSearch` already rejected anything that is not an in-app path. */
  redirectTo?: string
}

/**
 * The only screen outside the `_authenticated` guard. A successful login seeds the session probe, so
 * the guard lets the next navigation through without asking `GET /api/auth/me` again.
 */
export function SignInPage({ redirectTo }: Props) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { username: '', password: '' },
  })

  const signInMutation = useMutation({
    mutationFn: signIn,
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserQueryOptions.queryKey, user)
      router.history.push(redirectTo ?? '/')
    },
    onError: (error) => {
      // A `401` is the same answer for an unknown username and a wrong password: show it on the form
      // instead of letting the global mutation handler toast a generic message.
      form.setValue('password', '')
      form.setError('root', { message: normalizeApiError(error).message })
    },
  })

  return (
    <div className='flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10'>
      <div className='flex w-full max-w-sm flex-col gap-6'>
        <div className='flex items-center justify-center gap-2 text-lg font-bold'>
          <GraduationCap className='size-6' />
          <span>School Management</span>
        </div>
        <Card>
          <CardHeader className='text-center'>
            <CardTitle className='text-xl'>Sign in</CardTitle>
            <CardDescription>
              Use your school account to continue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                noValidate
                className='grid gap-4'
                onSubmit={form.handleSubmit((values) =>
                  signInMutation.mutate(values)
                )}
              >
                <FormField
                  control={form.control}
                  name='username'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input autoComplete='username' autoFocus {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='password'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <PasswordInput
                          autoComplete='current-password'
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {form.formState.errors.root?.message && (
                  <p className='text-sm text-destructive' role='alert'>
                    {form.formState.errors.root.message}
                  </p>
                )}
                <Button
                  type='submit'
                  className='w-full'
                  disabled={signInMutation.isPending}
                >
                  {signInMutation.isPending ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
