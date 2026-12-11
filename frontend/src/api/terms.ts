import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** Internal shape; `Term` is the public type consumers import. */
type TermFields = {
  name: string
  termNumber: number
  startDate: string
  endDate: string
  academicYear: Reference
}

export type Term = ResourceResponse<TermFields>

/**
 * `startDate`/`endDate` are ISO calendar dates (`yyyy-MM-dd`). The backend also
 * rejects a term outside its academic year and a duplicate `termNumber` (400/409).
 */
export type TermInput = {
  name: string
  termNumber: number
  startDate: string
  endDate: string
  academicYearId: number
}

/**
 * `/api/terms` filters on `academicYearId`. The calendar is national (decision
 * D13), so there is no `schoolId` to filter on any more.
 */
export type TermListParams = {
  page: number
  size: number
  sort: string
  academicYearId?: number
}

export async function listTerms(params: TermListParams) {
  const response = await apiClient.get<SpringPage<Term>>('/terms', { params })
  return response.data
}

export async function createTerm(input: TermInput) {
  const response = await apiClient.post<Term>('/terms', input)
  return response.data
}

export async function updateTerm(id: number, input: TermInput) {
  const response = await apiClient.put<Term>(`/terms/${id}`, input)
  return response.data
}

export async function deleteTerm(id: number) {
  await apiClient.delete(`/terms/${id}`)
}
