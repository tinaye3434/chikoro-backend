import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'
import {
  bulkInvoice,
  type BulkInvoiceInput,
  type BulkInvoiceReport,
} from '@/api/invoices'

/**
 * One mutation for both halves of the run, because the server answers the same
 * report either way: a dry run proves every row and rolls it back, a commit keeps
 * it. This mirrors `features/imports/use-import-mutation.ts` on purpose — the two
 * screens are the same idea over different inputs.
 *
 * A commit that created anything makes the invoice list stale, so `['invoices']`
 * is invalidated here rather than from the component; the prefix also refreshes
 * the payment form's invoice picker.
 */
export function useBulkInvoiceMutation(
  onReport: (report: BulkInvoiceReport) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: BulkInvoiceInput) => bulkInvoice(input),
    onSuccess: async (report) => {
      onReport(report)
      if (!report.dryRun && report.created > 0) {
        await queryClient.invalidateQueries({ queryKey: ['invoices'] })
      }
      const students = `student${report.total === 1 ? '' : 's'}`
      toast.success(
        report.dryRun
          ? `Checked ${report.total} ${students}: ${report.valid} ready`
          : `Billed ${report.created} of ${report.total} ${students}`
      )
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })
}
