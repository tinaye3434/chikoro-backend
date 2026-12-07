import { createFileRoute } from '@tanstack/react-router'
import { ComingSoonPage } from '@/features/coming-soon'

export const Route = createFileRoute('/_authenticated/$module')({
  component: ComingSoonPage,
})
