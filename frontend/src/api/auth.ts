import axios from 'axios'
import { apiClient } from './client'

/**
 * `RoleEnum` on the backend — the only names `POST /api/roles` accepts, and the
 * set the write gates are built on. Declared as a value array like every other
 * enum in `src/api/`, so the union, the labels and the roles form all read from
 * this one list (`specs/31-frontend-backend-sync.md` §D).
 */
export const ROLE_NAMES = ['ADMIN', 'LECTURER', 'STUDENT', 'GUARDIAN'] as const

export type RoleName = (typeof ROLE_NAMES)[number]

/** UI wording for `RoleEnum`; the API value is the bare enum name. */
export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: 'Administrator',
  LECTURER: 'Lecturer',
  STUDENT: 'Student',
  GUARDIAN: 'Guardian',
}

/**
 * `AuthUserResponse` (`specs/10-api-contract.md` §7) — the one body that is not a
 * `ResourceResponse`. `role` is what the write gates are built on: reads need
 * any session, writes need `ADMIN`.
 */
type AuthUser = {
  id: number
  username: string
  role: RoleName
}

/** Every failure that means "no session" rather than "the call is broken". */
export function isUnauthorized(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401
}

/**
 * `GET /api/auth/csrf` answers `204` and guarantees the non-HttpOnly `XSRF-TOKEN` cookie exists, which
 * axios echoes as `X-XSRF-TOKEN` on the next unsafe request. Login is CSRF-protected too, so this runs
 * first — also after a stale cookie was dropped by the browser.
 */
async function requestCsrfToken() {
  await apiClient.get('/auth/csrf')
}

export async function signIn(input: { username: string; password: string }) {
  await requestCsrfToken()
  const response = await apiClient.post<AuthUser>('/auth/login', input)
  return response.data
}

/**
 * The session probe. `null` is the anonymous answer (`401`), not an error: the guard reads it as "no
 * session" and a network failure still throws, so a broken backend is not mistaken for a signed-out one.
 */
export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await apiClient.get<AuthUser>('/auth/me')
    return response.data
  } catch (error) {
    if (isUnauthorized(error)) return null
    throw error
  }
}

/** Logout is idempotent for the SPA: an already-expired session is the state we wanted anyway. */
export async function signOut() {
  await requestCsrfToken()
  try {
    await apiClient.post('/auth/logout')
  } catch (error) {
    if (!isUnauthorized(error)) throw error
  }
}
