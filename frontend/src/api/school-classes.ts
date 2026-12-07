import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** Internal shape; `SchoolClass` is the public type consumers import. */
type SchoolClassFields = {
  name: string
  school: Reference
  programme: Reference
  startAcademicYear: Reference
  endAcademicYear: Reference
}

export type SchoolClass = ResourceResponse<SchoolClassFields>

/**
 * `SchoolClassService` also rejects a start/end year from another school and an
 * end year that precedes the start year (400).
 */
export type SchoolClassInput = {
  name: string
  schoolId: number
  programmeId: number
  startAcademicYearId: number
  endAcademicYearId: number
}

/** `/api/school-classes` filters on `schoolId`. */
export type SchoolClassListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listSchoolClasses(params: SchoolClassListParams) {
  const response = await apiClient.get<SpringPage<SchoolClass>>(
    '/school-classes',
    { params }
  )
  return response.data
}

export async function createSchoolClass(input: SchoolClassInput) {
  const response = await apiClient.post<SchoolClass>('/school-classes', input)
  return response.data
}

export async function updateSchoolClass(id: number, input: SchoolClassInput) {
  const response = await apiClient.put<SchoolClass>(
    `/school-classes/${id}`,
    input
  )
  return response.data
}

export async function deleteSchoolClass(id: number) {
  await apiClient.delete(`/school-classes/${id}`)
}
