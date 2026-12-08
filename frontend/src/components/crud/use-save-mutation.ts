import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

/** `id === null` means "create"; anything else is an update of that record. */
type SaveVariables<TInput> = { id: number | null; input: TInput }

type UseSaveMutationParams<TInput> = {
  /** Prefix to invalidate, e.g. `['students']` — matches list and detail keys. */
  resourceKey: readonly unknown[]
  /**
   * Extra prefixes to invalidate after a write, for resources whose save changes
   * a *different* row: a payment rewrites its invoice's totals and status, so the
   * payments page passes `[['invoices']]`.
   */
  alsoInvalidate?: readonly (readonly unknown[])[]
  create: (input: TInput) => Promise<unknown>
  update: (id: number, input: TInput) => Promise<unknown>
  createdMessage: string
  updatedMessage: string
}

/**
 * Create-or-update mutation for a module page. Field errors are left to the
 * form dialog (`normalizeApiError` → `form.setError`); this only owns the cache
 * invalidation and the success toast.
 */
export function useSaveMutation<TInput>({
  resourceKey,
  alsoInvalidate,
  create,
  update,
  createdMessage,
  updatedMessage,
}: UseSaveMutationParams<TInput>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: SaveVariables<TInput>) =>
      id === null ? create(input) : update(id, input),
    onSuccess: async (_, variables) => {
      await Promise.all(
        [resourceKey, ...(alsoInvalidate ?? [])].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      )
      toast.success(variables.id === null ? createdMessage : updatedMessage)
    },
  })
}
