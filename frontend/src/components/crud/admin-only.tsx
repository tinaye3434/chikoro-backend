import type { ReactNode } from 'react'
import { useCanWrite } from '@/features/auth/queries'

/**
 * Renders a write control only for the `ADMIN` role. The server answers `403` to
 * every other role's writes (`specs/10-api-contract.md` §7), so a non-admin sees
 * the rows and the details but no button that cannot work.
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const canWrite = useCanWrite()
  return canWrite ? <>{children}</> : null
}
