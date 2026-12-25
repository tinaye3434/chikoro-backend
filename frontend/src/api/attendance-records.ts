import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `AttendanceRecord` is the public type consumers import. The
 * entity field is `status` but the API exposes it as `present`, and the session
 * travels as a bare `attendanceSessionId` (no `Reference`), so a record cannot
 * name the session it belongs to.
 */
type AttendanceRecordFields = {
  attendanceSessionId: number
  student: Reference
  present: boolean
}

export type AttendanceRecord = ResourceResponse<AttendanceRecordFields>

/**
 * `status` is the stored boolean (`true` = present). The student must be
 * actively `ENROLLED` in the session's class for the term's academic year (`400`)
 * and a student can hold only one record per session (`409`).
 */
export type AttendanceRecordInput = {
  attendanceSessionId: number
  studentId: number
  status: boolean
}

/**
 * `/api/attendance-records` filters on `schoolId` (through the student),
 * `studentId`, `attendanceSessionId` and `status=true|false`.
 */
export type AttendanceRecordListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  attendanceSessionId?: number
  status?: boolean
}

export async function listAttendanceRecords(
  params: AttendanceRecordListParams
) {
  const response = await apiClient.get<SpringPage<AttendanceRecord>>(
    '/attendance-records',
    { params }
  )
  return response.data
}

export async function createAttendanceRecord(input: AttendanceRecordInput) {
  const response = await apiClient.post<AttendanceRecord>(
    '/attendance-records',
    input
  )
  return response.data
}

export async function updateAttendanceRecord(
  id: number,
  input: AttendanceRecordInput
) {
  const response = await apiClient.put<AttendanceRecord>(
    `/attendance-records/${id}`,
    input
  )
  return response.data
}

export async function deleteAttendanceRecord(id: number) {
  await apiClient.delete(`/attendance-records/${id}`)
}
