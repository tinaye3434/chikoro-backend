import { z } from 'zod'

/**
 * Mirrors `UserRequest`: `username` is `@NotBlank`, `roleId` is `@NotNull`, and
 * `password` is write-only — the service answers `400 "Password must be at least
 * 8 characters"` when it is missing on create, and keeps the stored hash when it
 * is blank on update (so "required on create" is enforced by the dialog, not
 * here).
 */
export const userSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  roleId: z.number('Role is required').positive('Role is required'),
  password: z
    .string()
    .trim()
    .min(8, 'Password must be at least 8 characters')
    .or(z.literal('')),
})

export type UserFormValues = z.infer<typeof userSchema>

/** The reset-password dialog has no username/role — only a new secret. */
export const resetPasswordSchema = z.object({
  password: z.string().trim().min(8, 'Password must be at least 8 characters'),
})

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
