import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { LogOut, UserRound } from 'lucide-react'
import { OFFICE_LABELS, ROLE_LABELS, signOut } from '@/api/auth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useCurrentUser } from './queries'

/**
 * Who is signed in, and the only way out. It renders nothing while the probe has not answered and for
 * an anonymous visitor — both cases are the guard's business, not the chrome's.
 */
export function UserMenu({ className }: { className?: string }) {
  const { data: user } = useCurrentUser()
  const queryClient = useQueryClient()
  const router = useRouter()

  const signOutMutation = useMutation({
    mutationFn: signOut,
    onSettled: () => {
      // The session is gone server-side, so drop every cached screen (the next user must not see the
      // previous one's rows) and land on the sign-in page.
      queryClient.clear()
      router.history.push('/sign-in')
    },
  })

  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' size='sm' className={cn('gap-2', className)}>
          <UserRound />
          <span className='max-w-40 truncate'>{user.username}</span>
          <span className='sr-only'>Open account menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-56'>
        <DropdownMenuLabel className='font-normal'>
          <span className='block truncate font-medium'>{user.username}</span>
          <span className='block text-xs text-muted-foreground'>
            {ROLE_LABELS[user.role]}
          </span>
          {/* Which slice of the hierarchy this session writes: the school, else the zone, else all. */}
          <span className='block text-xs text-muted-foreground'>
            {OFFICE_LABELS[user.office]}
            {user.school ? ` · ${user.school.label}` : null}
            {!user.school && user.zone ? ` · ${user.zone.label}` : null}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={signOutMutation.isPending}
          onSelect={() => signOutMutation.mutate()}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
