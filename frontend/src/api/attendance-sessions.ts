import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `AttendanceSession` is the public type consumers import.
 * `classCourse` carries only the course name and `term` only the term name (see
 * `EntityMapper`), so any label that needs the class comes from
 * `listClassCourseOptions()`/`listAttendanceSessionOptions()`.
 */
type AttendanceSessionFields = {
  classCourse: Reference
  term: Reference
  sessionDate: string
}

export type AttendanceSession = ResourceResponse<AttendanceSessionFields>

/**
 * One date of one offering. The server rejects a session whose date falls
 * outside the term (`400`) and a term from a different academic year than the
 * offering (`400`).
 */
export type AttendanceSessionInput = {
  classCourseId: number
  sessionDate: string
}

/**
 * `/api/attendance-sessions` filters on `schoolId` (through the class),
 * `termId` and `classCourseId`.
 */
export type AttendanceSessionListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  termId?: number
  classCourseId?: number
}

export async function listAttendanceSessions(
  params: AttendanceSessionListParams
) {
  const response = await apiClient.get<SpringPage<AttendanceSession>>(
    '/attendance-sessions',
    { params }
  )
  return response.data
}

export async function getAttendanceSession(id: number) {
  const response = await apiClient.get<AttendanceSession>(
    `/attendance-sessions/${id}`
  )
  return response.data
}

export async function createAttendanceSession(input: AttendanceSessionInput) {
  const response = await apiClient.post<AttendanceSession>(
    '/attendance-sessions',
    input
  )
  return response.data
}

export async function updateAttendanceSession(
  id: number,
  input: AttendanceSessionInput
) {
  const response = await apiClient.put<AttendanceSession>(
    `/attendance-sessions/${id}`,
    input
  )
  return response.data
}

export async function deleteAttendanceSession(id: number) {
  await apiClient.delete(`/attendance-sessions/${id}`)
}
