import { z } from 'zod'

/**
 * The canonical roles (`enums/RoleEnum.java`). `RoleService.canonicalName`
 * rejects anything else with `400`, so the form picks from these four instead of
 * letting a typo reach the server.
 */
export const ROLE_NAMES = ['ADMIN', 'LECTURER', 'STUDENT', 'GUARDIAN'] as const

export const roleSchema = z.object({
  name: z.enum(ROLE_NAMES, 'Choose a role name'),
})

export type RoleFormValues = z.infer<typeof roleSchema>
