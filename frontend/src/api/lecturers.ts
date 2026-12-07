import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** `Lecturer.gender` is a nullable single character on the backend. */
export const LECTURER_GENDERS = ['M', 'F'] as const
export type LecturerGender = (typeof LECTURER_GENDERS)[number]

/** Internal shape; `Lecturer` is the public type consumers import. */
type LecturerFields = {
  firstName: string
  lastName: string
  gender: LecturerGender | null
  email: string
  phoneNumber: string | null
  user: Reference
  school: Reference
}

export type Lecturer = ResourceResponse<LecturerFields>

/**
 * `email` is lower-cased on save and one user maps to at most one lecturer
 * (409 via `LecturerService`).
 */
export type LecturerInput = {
  firstName: string
  lastName: string
  gender: LecturerGender | null
  email: string
  phoneNumber: string
  userId: number
  schoolId: number
}

/** `/api/lecturers` filters on `schoolId`. */
export type LecturerListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listLecturers(params: LecturerListParams) {
  const response = await apiClient.get<SpringPage<Lecturer>>('/lecturers', {
    params,
  })
  return response.data
}

export async function createLecturer(input: LecturerInput) {
  const response = await apiClient.post<Lecturer>('/lecturers', input)
  return response.data
}

export async function updateLecturer(id: number, input: LecturerInput) {
  const response = await apiClient.put<Lecturer>(`/lecturers/${id}`, input)
  return response.data
}

export async function deleteLecturer(id: number) {
  await apiClient.delete(`/lecturers/${id}`)
}
