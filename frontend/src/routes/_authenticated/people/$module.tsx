import { createFileRoute } from '@tanstack/react-router'
import { moduleGroupById } from '@/components/layout/data/sidebar-data'
import { ComingSoonPage } from '@/features/coming-soon'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/people/$module')({
  component: PeopleModulePlaceholder,
})

function PeopleModulePlaceholder() {
  const { module } = Route.useParams()
  return <ComingSoonPage group={moduleGroupById.people} module={module} />
}
