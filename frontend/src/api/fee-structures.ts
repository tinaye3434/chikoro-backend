import { apiClient } from './client'
import type { Currency } from './currency'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `FeeStructure` is the public type consumers import. A fee
 * structure is fee type plus school plus amount plus currency — there is no
 * term, and `EntityMapper` labels both references by their `name`.
 */
type FeeStructureFields = {
  school: Reference
  feeType: Reference
  amount: number
  currency: Currency
}

export type FeeStructure = ResourceResponse<FeeStructureFields>

/**
 * `amount` is `@NotNull @DecimalMin(value = "0", inclusive = false)`, so it must
 * be strictly positive. The triple `(schoolId, feeTypeId, currency)` is unique —
 * a repeat is a `409` with a message and no `fieldErrors`.
 */
export type FeeStructureInput = {
  schoolId: number
  feeTypeId: number
  amount: number
  currency: Currency
}

/** `/api/fee-structures` filters on `schoolId` only. */
export type FeeStructureListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listFeeStructures(params: FeeStructureListParams) {
  const response = await apiClient.get<SpringPage<FeeStructure>>(
    '/fee-structures',
    { params }
  )
  return response.data
}

export async function createFeeStructure(input: FeeStructureInput) {
  const response = await apiClient.post<FeeStructure>('/fee-structures', input)
  return response.data
}

export async function updateFeeStructure(id: number, input: FeeStructureInput) {
  const response = await apiClient.put<FeeStructure>(
    `/fee-structures/${id}`,
    input
  )
  return response.data
}

export async function deleteFeeStructure(id: number) {
  await apiClient.delete(`/fee-structures/${id}`)
}
