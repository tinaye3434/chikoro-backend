import { z } from 'zod'

/**
 * Mirrors `LoginRequest`: both fields are `@NotBlank` on the backend, so the form refuses an empty
 * submit before spending a round trip on a `400`. The password policy is a *creation* rule and is
 * deliberately not repeated here.
 */
export const signInSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export type SignInValues = z.infer<typeof signInSchema>
