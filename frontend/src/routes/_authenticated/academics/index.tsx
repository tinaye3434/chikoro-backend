import { createFileRoute } from '@tanstack/react-router'
import { AcademicsDashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/academics/')({
  component: AcademicsDashboard,
})
