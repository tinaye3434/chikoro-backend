import { createFileRoute } from '@tanstack/react-router'
import { moduleGroupById } from '@/components/layout/data/sidebar-data'
import { GroupLayout } from '@/components/layout/group-layout'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/system')({
  component: SystemGroupLayout,
})

function SystemGroupLayout() {
  return <GroupLayout group={moduleGroupById.system} />
}
