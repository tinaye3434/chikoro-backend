import { z } from 'zod'

/**
 * Mirrors `UserRequest`: `username` is `@NotBlank`, `roleId` is `@NotNull`, and
 * `password` is write-only — the service answers `400 "Password must be at least
 * 8 characters"` when it is missing on create, and keeps the stored hash when it
 * is blank on update (so "required on create" is enforced by the dialog, not
 * here).
 *
 * `zoneId` and `schoolId` are the account's scope (D12): which one applies is
 * decided by the selected role's office (`ROLE_OFFICES`), and the dialog requires
 * the one that does — the server also answers `400 "A school account needs a
 * school"` when an office above a school provisions a school-level account
 * without one (D19). Both are nullable in the model because an office account
 * carries neither.
 */
export const userSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  roleId: z.number('Role is required').positive('Role is required'),
  password: z
    .string()
    .trim()
    .min(8, 'Password must be at least 8 characters')
    .or(z.literal('')),
  zoneId: z.number().int().positive().nullable(),
  schoolId: z.number().int().positive().nullable(),
})

export type UserFormValues = z.infer<typeof userSchema>

/** The reset-password dialog has no username/role — only a new secret. */
export const resetPasswordSchema = z.object({
  password: z.string().trim().min(8, 'Password must be at least 8 characters'),
})

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
