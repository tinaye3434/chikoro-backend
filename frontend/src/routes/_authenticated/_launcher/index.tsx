import { createFileRoute } from '@tanstack/react-router'
import { GroupLauncher } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/_launcher/')({
  component: GroupLauncher,
})
