import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** `EnrollmentStatus` on the backend; `student-enrollments.status` is never null. */
export const ENROLLMENT_STATUSES = [
  'ENROLLED',
  'COMPLETED',
  'WITHDRAWN',
] as const
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number]

/** Internal shape; `StudentEnrollment` is the public type consumers import. */
type StudentEnrollmentFields = {
  student: Reference
  classAcademicYear: Reference
  studyYear: number
  enrollmentDate: string
  status: EnrollmentStatus
}

export type StudentEnrollment = ResourceResponse<StudentEnrollmentFields>

/**
 * `studyYear` is the level the student sits at (D23): required, `@Min(1)` and at
 * most the programme's `durationYears` (`400`). `status` defaults to `ENROLLED`
 * and `enrollmentDate` to today on the server; the date must fall inside the
 * class year's academic year (`400`) and a student can hold only one `ENROLLED`
 * row per academic year (`409`).
 */
export type StudentEnrollmentInput = {
  studentId: number
  classAcademicYearId: number
  studyYear: number
  enrollmentDate: string
  status: EnrollmentStatus
}

/**
 * `/api/student-enrollments` filters on `schoolId` (through the student),
 * `studentId`, `classAcademicYearId` and `status`.
 */
export type StudentEnrollmentListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  classAcademicYearId?: number
  status?: EnrollmentStatus
}

export async function listStudentEnrollments(
  params: StudentEnrollmentListParams
) {
  const response = await apiClient.get<SpringPage<StudentEnrollment>>(
    '/student-enrollments',
    { params }
  )
  return response.data
}

export async function createStudentEnrollment(input: StudentEnrollmentInput) {
  const response = await apiClient.post<StudentEnrollment>(
    '/student-enrollments',
    input
  )
  return response.data
}

export async function updateStudentEnrollment(
  id: number,
  input: StudentEnrollmentInput
) {
  const response = await apiClient.put<StudentEnrollment>(
    `/student-enrollments/${id}`,
    input
  )
  return response.data
}

export async function deleteStudentEnrollment(id: number) {
  await apiClient.delete(`/student-enrollments/${id}`)
}
