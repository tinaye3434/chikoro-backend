import { createFileRoute } from '@tanstack/react-router'
import { LauncherLayout } from '@/components/layout/launcher-layout'

export const Route = createFileRoute('/_authenticated/_launcher')({
  component: LauncherLayout,
})
