import { apiClient } from './client'
import type { ResultStatus } from './result-status'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `CourseworkResult` is the public type consumers import. The
 * offering travels as a bare `classCourseId` (no `Reference`), so a row cannot
 * name the course it belongs to — the table labels it from
 * `listClassCourseOptions()`.
 */
type CourseworkResultFields = {
  student: Reference
  classCourseId: number
  term: Reference
  mark: number
  maxMark: number
  status: ResultStatus
}

export type CourseworkResult = ResourceResponse<CourseworkResultFields>

/**
 * `status` is derived server-side from `mark`/`maxMark` and must never be sent.
 * `mark` must satisfy `0 <= mark <= maxMark` and `maxMark > 0` (`400`); a
 * student can hold only one result per (offering, term) (`409`); and the student
 * must be actively `ENROLLED` in the offering's class (`400`).
 */
export type CourseworkResultInput = {
  studentId: number
  classCourseId: number
  termId: number
  mark: number
  maxMark: number
}

/**
 * `/api/coursework-results` filters on `schoolId` (through the student),
 * `studentId`, `termId`, `classCourseId` and `status`.
 */
export type CourseworkResultListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  termId?: number
  classCourseId?: number
  status?: ResultStatus
}

export async function listCourseworkResults(
  params: CourseworkResultListParams
) {
  const response = await apiClient.get<SpringPage<CourseworkResult>>(
    '/coursework-results',
    { params }
  )
  return response.data
}

export async function createCourseworkResult(input: CourseworkResultInput) {
  const response = await apiClient.post<CourseworkResult>(
    '/coursework-results',
    input
  )
  return response.data
}

export async function updateCourseworkResult(
  id: number,
  input: CourseworkResultInput
) {
  const response = await apiClient.put<CourseworkResult>(
    `/coursework-results/${id}`,
    input
  )
  return response.data
}

export async function deleteCourseworkResult(id: number) {
  await apiClient.delete(`/coursework-results/${id}`)
}
