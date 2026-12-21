import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `ClassAcademicYear` is the public type consumers import. The
 * level a student sits at lives on the enrolment (D23), not on this row.
 */
type ClassAcademicYearFields = {
  schoolClass: Reference
  academicYear: Reference
}

export type ClassAcademicYear = ResourceResponse<ClassAcademicYearFields>

/**
 * `ClassAcademicYearService` rejects an academic year outside the class
 * duration (400) and a second row for one (class, academic year) is a 409.
 */
export type ClassAcademicYearInput = {
  schoolClassId: number
  academicYearId: number
}

/**
 * `/api/class-academic-years` filters on `schoolId` (via the class) plus
 * `schoolClassId` and `academicYearId`.
 */
export type ClassAcademicYearListParams = {
  page: number
  size: number
  sort: string
  schoolClassId?: number
  academicYearId?: number
}

export async function listClassAcademicYears(
  params: ClassAcademicYearListParams
) {
  const response = await apiClient.get<SpringPage<ClassAcademicYear>>(
    '/class-academic-years',
    { params }
  )
  return response.data
}

export async function createClassAcademicYear(input: ClassAcademicYearInput) {
  const response = await apiClient.post<ClassAcademicYear>(
    '/class-academic-years',
    input
  )
  return response.data
}

export async function updateClassAcademicYear(
  id: number,
  input: ClassAcademicYearInput
) {
  const response = await apiClient.put<ClassAcademicYear>(
    `/class-academic-years/${id}`,
    input
  )
  return response.data
}

export async function deleteClassAcademicYear(id: number) {
  await apiClient.delete(`/class-academic-years/${id}`)
}
