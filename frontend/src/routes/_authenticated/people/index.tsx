import { createFileRoute } from '@tanstack/react-router'
import { PeopleDashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/people/')({
  component: PeopleDashboard,
})
