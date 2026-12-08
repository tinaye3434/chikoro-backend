import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `FeeType` is the public type consumers import. `FeeTypeService`
 * normalises `code` with `trim().toUpperCase()`, so whatever is sent comes back
 * in upper case.
 */
type FeeTypeFields = {
  code: string
  name: string
}

export type FeeType = ResourceResponse<FeeTypeFields>

/** Both fields are `@NotBlank`; a duplicate `code` is a `409` with a message. */
export type FeeTypeInput = {
  code: string
  name: string
}

/** `/api/fee-types` is a global catalogue and declares no filters. */
export type FeeTypeListParams = {
  page: number
  size: number
  sort: string
}

export async function listFeeTypes(params: FeeTypeListParams) {
  const response = await apiClient.get<SpringPage<FeeType>>('/fee-types', {
    params,
  })
  return response.data
}

export async function createFeeType(input: FeeTypeInput) {
  const response = await apiClient.post<FeeType>('/fee-types', input)
  return response.data
}

export async function updateFeeType(id: number, input: FeeTypeInput) {
  const response = await apiClient.put<FeeType>(`/fee-types/${id}`, input)
  return response.data
}

export async function deleteFeeType(id: number) {
  await apiClient.delete(`/fee-types/${id}`)
}
