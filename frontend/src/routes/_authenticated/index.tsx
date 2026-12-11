import { createFileRoute } from '@tanstack/react-router'
import { HomeDashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/')({
  component: HomeDashboard,
})
