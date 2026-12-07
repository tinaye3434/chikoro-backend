import { createFileRoute } from '@tanstack/react-router'
import { moduleGroupById } from '@/components/layout/data/sidebar-data'
import { ComingSoonPage } from '@/features/coming-soon'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/$module')({
  component: AcademicsModulePlaceholder,
})

function AcademicsModulePlaceholder() {
  const { module } = Route.useParams()
  return <ComingSoonPage group={moduleGroupById.academics} module={module} />
}
