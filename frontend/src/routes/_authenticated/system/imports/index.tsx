import { createFileRoute } from '@tanstack/react-router'
import { ImportsPage } from '@/features/imports'

export const Route = createFileRoute('/_authenticated/system/imports/')({
  component: ImportsPage,
})
