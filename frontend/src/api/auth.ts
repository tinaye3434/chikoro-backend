import axios from 'axios'
import { apiClient } from './client'
import type { Reference } from './types'

/**
 * `RoleEnum` on the backend — the only names `POST /api/roles` accepts, and the
 * set the write gates are built on. Declared as a value array like every other
 * enum in `src/api/`, so the union, the labels and the roles form all read from
 * this one list (`specs/31-frontend-backend-sync.md` §D).
 *
 * Seven roles in four offices (`specs/10-api-contract.md` §7, decisions D12, D16 and D17): the
 * super, national, zonal and school administrators write - each in its own
 * column - while the lecturer owns the marks, the class representative the
 * register and the student reads.
 */
export const ROLE_NAMES = [
  'SUPER_ADMIN',
  'NATIONAL_ADMIN',
  'ZONAL_ADMIN',
  'SCHOOL_ADMIN',
  'LECTURER',
  'CLASS_REP',
  'STUDENT',
] as const

export type RoleName = (typeof ROLE_NAMES)[number]

/** UI wording for `RoleEnum`; the API value is the bare enum name. */
export const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: 'Super administrator',
  NATIONAL_ADMIN: 'National administrator',
  ZONAL_ADMIN: 'Zonal administrator',
  SCHOOL_ADMIN: 'School administrator',
  LECTURER: 'Lecturer',
  CLASS_REP: 'Class representative',
  STUDENT: 'Student',
}

/** The three levels of the hierarchy; `AuthUserResponse.office` carries one of these. */
export type OfficeName = 'SYSTEM' | 'NATIONAL' | 'ZONAL' | 'SCHOOL'

/** UI wording for `OfficeName`; the account menu reads it. */
export const OFFICE_LABELS: Record<OfficeName, string> = {
  SYSTEM: 'System',
  NATIONAL: 'National office',
  ZONAL: 'Zonal office',
  SCHOOL: 'School office',
}

/**
 * `RoleEnum.office()` — the office a role belongs to, which is what decides the scope its account
 * carries (D12, `specs/11-resource-fields.md`): a zonal account belongs to a zone, every school-level
 * role to a school, and the super and national offices to neither. The user form reads this map to
 * show the one scope field a role can have, so it never keeps a second copy of the rule.
 */
export const ROLE_OFFICES: Record<RoleName, OfficeName> = {
  SUPER_ADMIN: 'SYSTEM',
  NATIONAL_ADMIN: 'NATIONAL',
  ZONAL_ADMIN: 'ZONAL',
  SCHOOL_ADMIN: 'SCHOOL',
  LECTURER: 'SCHOOL',
  CLASS_REP: 'SCHOOL',
  STUDENT: 'SCHOOL',
}

/**
 * `RoleEnum.permissions()` — the write areas the server allows for this session,
 * the `area:write` strings of `enums/WriteArea.java`, whose writers
 * `RoleEnum.mayWrite(area)` decides: the super administrator
 * writes every column, national writes the national catalogue, zonal writes the
 * schools, the school office writes the people and the money, a lecturer owns
 * the marks and the register, and a class representative only the register
 * (D16, D17). The zone-to-school mapping (`zone-schools:write`) is the one column
 * the national office and the zonal office share (D21). `/api/roles` is the super
 * administrator\''s alone and `/api/users` is delegated. Reads need no permission:
 * every signed-in role may read.
 */
export type Permission =
  | 'zones:write'
  | 'roles:write'
  | 'users:write'
  | 'catalogue:write'
  | 'schools:write'
  | 'zone-schools:write'
  | 'school-data:write'
  | 'attendance-sessions:write'
  | 'attendance-records:write'
  | 'results:write'
  | 'imports:write'

/** The four roles that own an administrator login; the rest are the people of a school. */
export const OFFICE_ROLES: readonly RoleName[] = [
  'SUPER_ADMIN',
  'NATIONAL_ADMIN',
  'ZONAL_ADMIN',
  'SCHOOL_ADMIN',
]

/**
 * `AuthUserResponse` (`specs/10-api-contract.md` §7) — the one body that is not a
 * `ResourceResponse`. `permissions` is what the write gates are built on; `zone`
 * and `school` say which slice of the hierarchy this session belongs to.
 */
type AuthUser = {
  id: number
  username: string
  role: RoleName
  office: OfficeName
  zone: Reference | null
  school: Reference | null
  studentId: number | null
  staffId: number | null
  classRepOf: { placementId: number; schoolClass: Reference; term: Reference }[]
  permissions: Permission[]
  provisionableRoles: RoleName[]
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
