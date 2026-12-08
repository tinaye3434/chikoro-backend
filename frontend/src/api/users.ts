import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `User` is the public type consumers import. `role` arrives as
 * a `Reference`, so a row can name — and pre-select — its role without a probe.
 */
type UserFields = {
  username: string
  role: Reference
}

export type User = ResourceResponse<UserFields>

/**
 * `password` is write-only (`specs/10-api-contract.md` §7): required on create,
 * and when it is blank on update the stored hash is kept. It never comes back.
 */
export type UserInput = {
  username: string
  roleId: number
  password?: string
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
