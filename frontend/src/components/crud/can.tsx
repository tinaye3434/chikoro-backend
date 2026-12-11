import type { ReactNode } from 'react'
import type { Permission } from '@/api/auth'
import { useCan } from '@/features/auth/queries'

/**
 * Renders a write control only when the session holds `permission` — e.g.
 * `<Can permission='schools:write'>` around a school's edit button.
 *
 * Every table in the app wraps its row buttons in one, with the permission of
 * the resource's writer column (`specs/10-api-contract.md` §7): the super
 * administrator writes every column, national writes the zones, the roles and
 * the national catalogue (`catalogue:write`), zonal writes the schools
 * (`schools:write`), the school office writes the people and the money of its
 * school (`school-data:write`), the lecturer owns the marks (`results:write`)
 * and the sessions (`attendance-sessions:write`), and the class representative
 * only the register (`attendance-records:write`). The server answers `403` to
 * every other role anyway, so the SPA shows the rows and the details but no
 * button that cannot work.
 */
export function Can({
  permission,
  children,
}: {
  permission: Permission
  children: ReactNode
}) {
  return useCan(permission) ? <>{children}</> : null
}
