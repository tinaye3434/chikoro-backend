import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** Internal shape; `AcademicYear` is the public type consumers import. */
type AcademicYearFields = {
  name: string
  startDate: string
  endDate: string
  school: Reference
}

export type AcademicYear = ResourceResponse<AcademicYearFields>

/**
 * `startDate`/`endDate` are ISO calendar dates (`yyyy-MM-dd`). The backend also
 * rejects an end date before the start date (400).
 */
export type AcademicYearInput = {
  name: string
  startDate: string
  endDate: string
  schoolId: number
}

/** `/api/academic-years` filters on `schoolId`. */
export type AcademicYearListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listAcademicYears(params: AcademicYearListParams) {
  const response = await apiClient.get<SpringPage<AcademicYear>>(
    '/academic-years',
    { params }
  )
  return response.data
}

export async function createAcademicYear(input: AcademicYearInput) {
  const response = await apiClient.post<AcademicYear>('/academic-years', input)
  return response.data
}

export async function updateAcademicYear(id: number, input: AcademicYearInput) {
  const response = await apiClient.put<AcademicYear>(
    `/academic-years/${id}`,
    input
  )
  return response.data
}

export async function deleteAcademicYear(id: number) {
  await apiClient.delete(`/academic-years/${id}`)
}
