import { apiClient } from './client'
import type { ResultStatus } from './result-status'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * Internal shape; `AnnualExamResult` is the public type consumers import. There
 * is no term: an annual exam covers the whole academic year. The offering
 * travels as a bare `classCourseId` (no `Reference`), so the table labels it
 * from `listClassCourseOptions()`.
 */
type AnnualExamResultFields = {
  studentEnrollment: Reference
  course: Reference
  mark: number
  maxMark: number
  status: ResultStatus
}

export type AnnualExamResult = ResourceResponse<AnnualExamResultFields>

/**
 * `status` is derived server-side from `mark`/`maxMark` and must never be sent.
 * `mark` must satisfy `0 <= mark <= maxMark` and `maxMark > 0` (`400`); a
 * student can hold only one annual result per offering (`409`); and the student
 * must be actively `ENROLLED` in the offering's class (`400`).
 */
export type AnnualExamResultInput = {
  studentEnrollmentId: number
  courseId: number
  mark: number
  maxMark: number
}

/**
 * `/api/annual-exam-results` filters on `schoolId` (through the student),
 * `studentId`, `classCourseId` and `status` — no `termId`.
 */
export type AnnualExamResultListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  classCourseId?: number
  status?: ResultStatus
}

export async function listAnnualExamResults(
  params: AnnualExamResultListParams
) {
  const response = await apiClient.get<SpringPage<AnnualExamResult>>(
    '/annual-exam-results',
    { params }
  )
  return response.data
}

export async function createAnnualExamResult(input: AnnualExamResultInput) {
  const response = await apiClient.post<AnnualExamResult>(
    '/annual-exam-results',
    input
  )
  return response.data
}

export async function updateAnnualExamResult(
  id: number,
  input: AnnualExamResultInput
) {
  const response = await apiClient.put<AnnualExamResult>(
    `/annual-exam-results/${id}`,
    input
  )
  return response.data
}

export async function deleteAnnualExamResult(id: number) {
  await apiClient.delete(`/annual-exam-results/${id}`)
}
