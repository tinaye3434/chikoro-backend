import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/** `StatusEnum` on the backend; `schools.status` is never null. */
export const SCHOOL_STATUSES = ['ACTIVE', 'INACTIVE'] as const
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number]

/** Internal shape; `School` is the public type consumers import. */
type SchoolFields = {
  name: string
  email: string | null
  phoneNumber: string | null
  address: string | null
  status: SchoolStatus
}

export type School = ResourceResponse<SchoolFields>

export type SchoolInput = {
  name: string
  email: string
  phoneNumber: string
  address: string
  status: SchoolStatus
}

/** `/api/schools` declares no filters, so there is no `schoolId`/`status` param. */
export type SchoolListParams = {
  page: number
  size: number
  sort: string
}

export async function listSchools(params: SchoolListParams) {
  const response = await apiClient.get<SpringPage<School>>('/schools', {
    params,
  })
  return response.data
}

export async function createSchool(input: SchoolInput) {
  const response = await apiClient.post<School>('/schools', input)
  return response.data
}

export async function updateSchool(id: number, input: SchoolInput) {
  const response = await apiClient.put<School>(`/schools/${id}`, input)
  return response.data
}

export async function deleteSchool(id: number) {
  await apiClient.delete(`/schools/${id}`)
}
