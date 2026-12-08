import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/** Internal shape; `Role` is the public type consumers import. */
type RoleFields = {
  name: string
}

export type Role = ResourceResponse<RoleFields>

/**
 * `RoleService` rejects a name outside `RoleEnum` with `400` and a duplicate
 * with `409`; both surface through `normalizeApiError`.
 */
export type RoleInput = {
  name: string
}

/** `/api/roles` declares no filters, so there is no `name` param. */
export type RoleListParams = {
  page: number
  size: number
  sort: string
}

export async function listRoles(params: RoleListParams) {
  const response = await apiClient.get<SpringPage<Role>>('/roles', { params })
  return response.data
}

export async function createRole(input: RoleInput) {
  const response = await apiClient.post<Role>('/roles', input)
  return response.data
}

export async function updateRole(id: number, input: RoleInput) {
  const response = await apiClient.put<Role>(`/roles/${id}`, input)
  return response.data
}

export async function deleteRole(id: number) {
  await apiClient.delete(`/roles/${id}`)
}
