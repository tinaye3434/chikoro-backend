import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `AcademicYear` is the public type consumers import. The calendar is national
 * (decision D13), so there is no `school` reference any more.
 */
type AcademicYearFields = {
  name: string
  startDate: string
  endDate: string
}

export type AcademicYear = ResourceResponse<AcademicYearFields>

/**
 * `startDate`/`endDate` are ISO calendar dates (`yyyy-MM-dd`). The backend also rejects an end date
 * before the start date (400), and a name that already exists is a `409` for the whole country.
 */
export type AcademicYearInput = {
  name: string
  startDate: string
  endDate: string
}

/** `/api/academic-years` has no filters: the calendar is national. */
export type AcademicYearListParams = {
  page: number
  size: number
  sort: string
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
