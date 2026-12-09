import { z } from 'zod'
import { ROLE_NAMES } from '@/api/auth'

/**
 * The canonical roles (`enums/RoleEnum.java`) are the list `api/auth.ts` already
 * declares for `RoleName`/`ROLE_LABELS`, so this form cannot offer a name the API
 * rejects — `RoleService.canonicalName` answers `400` for anything else.
 */
export const roleSchema = z.object({
  name: z.enum(ROLE_NAMES, 'Choose a role name'),
})

export type RoleFormValues = z.infer<typeof roleSchema>
