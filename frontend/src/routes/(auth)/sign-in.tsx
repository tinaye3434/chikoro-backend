import { createFileRoute, redirect } from '@tanstack/react-router'
import { currentUserQueryOptions } from '@/features/auth/queries'
import { parseSignInSearch } from '@/features/auth/search'
import { SignInPage } from '@/features/auth/sign-in'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/(auth)/sign-in')({
  validateSearch: parseSignInSearch,
  /** A signed-in visitor has no business on the form: send them where they were going. */
  beforeLoad: async ({ context, search }) => {
    const user = await context.queryClient.ensureQueryData(
      currentUserQueryOptions
    )
    if (user) {
      throw redirect({ href: search.redirect ?? '/', replace: true })
    }
  },
  component: SignInRoute,
})

function SignInRoute() {
  const search = Route.useSearch()
  return <SignInPage redirectTo={search.redirect} />
}
