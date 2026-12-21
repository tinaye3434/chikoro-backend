import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `User` is the public type consumers import. `role` arrives as
 * a `Reference`, so a row can name — and pre-select — its role without a probe.
 */
type UserFields = {
  username: string
  role: Reference
  /** `null` unless the role is zonal (D12). */
  zone: Reference | null
  /** `null` unless the role sits in a school. */
  school: Reference | null
}

export type User = ResourceResponse<UserFields>

/**
 * The first password of an account the API provisions with a student or staff record (D22) - the
 * server's `UserService.INITIAL_PERSON_PASSWORD`. The forms only show it; the school office hands it
 * to the person and resets it here when they pick their own.
 */
export const PERSON_INITIAL_PASSWORD = 'password@123'

/**
 * `password` is write-only (`specs/10-api-contract.md` §7): required on create,
 * and when it is blank on update the stored hash is kept. It never comes back.
 *
 * `zoneId` belongs to a zonal account and `schoolId` to a school-level one; the
 * server refuses either on an office account (`400`) and sends an omitted scope
 * back unchanged on update. A school office's accounts take the office's own
 * campus whether or not `schoolId` is sent, and naming another campus is a `403`
 * (D19).
 */
export type UserInput = {
  username: string
  roleId: number
  password?: string
  zoneId?: number
  schoolId?: number
}

/** `/api/users` declares no filters, so there is no role/username param. */
export type UserListParams = {
  page: number
  size: number
  sort: string
}

export async function listUsers(params: UserListParams) {
  const response = await apiClient.get<SpringPage<User>>('/users', { params })
  return response.data
}

export async function createUser(input: UserInput) {
  const response = await apiClient.post<User>('/users', input)
  return response.data
}

export async function updateUser(id: number, input: UserInput) {
  const response = await apiClient.put<User>(`/users/${id}`, input)
  return response.data
}

export async function deleteUser(id: number) {
  await apiClient.delete(`/users/${id}`)
}

/**
 * `POST /api/users/{id}/password` answers `204` and ends every session of that
 * account — including yours if you reset your own password.
 */
export async function resetUserPassword(id: number, password: string) {
  await apiClient.post(`/users/${id}/password`, { password })
}
