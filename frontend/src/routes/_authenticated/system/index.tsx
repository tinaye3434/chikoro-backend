import { createFileRoute } from '@tanstack/react-router'
import { SystemDashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/system/')({
  component: SystemDashboard,
})
