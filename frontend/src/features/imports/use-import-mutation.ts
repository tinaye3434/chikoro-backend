import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'
import { runImport, type ImportReport, type ImportRow } from '@/api/imports'

type Variables = {
  resource: string
  rows: ImportRow[]
  dryRun: boolean
}

/**
 * One mutation for both halves of the feature, because the server answers the
 * same report either way: a dry run proves the rows and rolls them back, a commit
 * keeps them.
 *
 * A commit that created anything makes the resource's list stale, so its key
 * prefix (`['schools']`, `['students']`, …) is invalidated through the query
 * client here rather than from a component.
 */
export function useImportMutation(onReport: (report: ImportReport) => void) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ resource, rows, dryRun }: Variables) =>
      runImport(resource, rows, dryRun),
    onSuccess: async (report) => {
      onReport(report)
      if (!report.dryRun && report.created > 0) {
        await queryClient.invalidateQueries({ queryKey: [report.resource] })
      }
      toast.success(
        report.dryRun
          ? `Checked ${report.total} row${report.total === 1 ? '' : 's'}: ${report.valid} ready`
          : `Imported ${report.created} of ${report.total} row${report.total === 1 ? '' : 's'}`
      )
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })
}
