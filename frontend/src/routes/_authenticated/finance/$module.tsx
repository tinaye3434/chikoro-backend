import { createFileRoute } from '@tanstack/react-router'
import { moduleGroupById } from '@/components/layout/data/sidebar-data'
import { ComingSoonPage } from '@/features/coming-soon'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance/$module')({
  component: FinanceModulePlaceholder,
})

function FinanceModulePlaceholder() {
  const { module } = Route.useParams()
  return <ComingSoonPage group={moduleGroupById.finance} module={module} />
}
