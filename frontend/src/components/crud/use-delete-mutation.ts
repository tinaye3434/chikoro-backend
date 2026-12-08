import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'

type UseDeleteMutationParams<TRecord extends { id: number }> = {
  /** Prefix to invalidate, e.g. `['students']` — matches list and detail keys. */
  resourceKey: readonly unknown[]
  /**
   * Extra prefixes to invalidate after the delete, e.g. `[['invoices']]`: deleting
   * a payment gives its invoice its balance back.
   */
  alsoInvalidate?: readonly (readonly unknown[])[]
  remove: (id: number) => Promise<unknown>
  successMessage: string
  /** Runs after the cache is invalidated, e.g. closing the confirm dialog. */
  onDeleted?: (record: TRecord) => void
}

/** Soft-delete (`DELETE` → `204`) mutation shared by every module page. */
export function useDeleteMutation<TRecord extends { id: number }>({
  resourceKey,
  alsoInvalidate,
  remove,
  successMessage,
  onDeleted,
}: UseDeleteMutationParams<TRecord>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (record: TRecord) => remove(record.id),
    onSuccess: async (_, record) => {
      await Promise.all(
        [resourceKey, ...(alsoInvalidate ?? [])].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey })
        )
      )
      onDeleted?.(record)
      toast.success(successMessage)
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })
}
