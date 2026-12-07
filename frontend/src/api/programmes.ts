import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/** Internal shape; `Programme` is the public type consumers import. */
type ProgrammeFields = {
  code: string
  name: string
  durationYears: number
}

export type Programme = ResourceResponse<ProgrammeFields>

/** `ProgrammeService` normalises `code` with `trim().toUpperCase()`. */
export type ProgrammeInput = {
  code: string
  name: string
  durationYears: number
}

/** `/api/programmes` declares no filters, so there is no `schoolId`/`status` param. */
export type ProgrammeListParams = {
  page: number
  size: number
  sort: string
}

export async function listProgrammes(params: ProgrammeListParams) {
  const response = await apiClient.get<SpringPage<Programme>>('/programmes', {
    params,
  })
  return response.data
}

export async function createProgramme(input: ProgrammeInput) {
  const response = await apiClient.post<Programme>('/programmes', input)
  return response.data
}

export async function updateProgramme(id: number, input: ProgrammeInput) {
  const response = await apiClient.put<Programme>(`/programmes/${id}`, input)
  return response.data
}

export async function deleteProgramme(id: number) {
  await apiClient.delete(`/programmes/${id}`)
}
