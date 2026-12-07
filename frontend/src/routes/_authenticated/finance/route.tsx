import { createFileRoute } from '@tanstack/react-router'
import { moduleGroupById } from '@/components/layout/data/sidebar-data'
import { GroupLayout } from '@/components/layout/group-layout'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/finance')({
  component: FinanceGroupLayout,
})

function FinanceGroupLayout() {
  return <GroupLayout group={moduleGroupById.finance} />
}
