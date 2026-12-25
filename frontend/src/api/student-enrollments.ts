import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** `EnrollmentStatus` on the backend; `student-enrollments.status` is never null. */
export const ENROLLMENT_STATUSES = [
  'ENROLLED',
  'COMPLETED',
  'DEFERRED',
  'WITHDRAWN',
] as const
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number]

/** Internal shape; `StudentEnrollment` is the public type consumers import. */
type StudentEnrollmentFields = {
  student: Reference
  programme: Reference
  academicYear: Reference
  schoolClassId: number
  schoolClassName: string
  classRepresentative?: boolean
  studyYear: number
  enrollmentDate: string
  status: EnrollmentStatus
  previousEnrollmentId?: number
  progression?: {
    status: string
    nextEnrollmentId?: number
    reviewReason?: string
    decisionId?: number
  }
  reconciliationRequired?: boolean
}

export type StudentEnrollment = ResourceResponse<StudentEnrollmentFields>

/**
 * One annual enrolment: programme and academic year, plus study level.
 * `status` defaults to `ENROLLED` and
 * `enrollmentDate` to today on the server; the date must fall inside the
 * academic year (`400`) and a student can hold only one enrolment per academic
 * year (`409`).
 */
export type StudentEnrollmentInput = {
  studentId: number
  programmeId: number
  academicYearId: number
  studyYear: number
  enrollmentDate: string
  status: EnrollmentStatus
  schoolClassId: number
  previousEnrollmentId?: number
}

/**
 * `/api/student-enrollments` filters on `schoolId` (through the student),
 * `studentId`, `programmeId`, `academicYearId` and `status`.
 */
export type StudentEnrollmentListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  studentId?: number
  programmeId?: number
  academicYearId?: number
  status?: EnrollmentStatus
}

export type BulkEnrollmentInput = {
  dryRun: boolean
  schoolId?: number
  academicYearId: number
  programmeId: number
  studyYear: number
  enrollmentDate?: string
  students: Array<{
    studentId: number
    schoolClassId: number
  }>
}

export type EnrollmentHistory = {
  assignments: Array<{
    schoolClass: Reference
    startDate: string
    endDate?: string
  }>
  years: StudentEnrollment[]
}

export async function transferEnrollment(
  id: number,
  input: { schoolClassId: number; effectiveDate: string }
) {
  const response = await apiClient.post<StudentEnrollment>(
    `/student-enrollments/${id}/transfer`,
    input
  )
  return response.data
}
export async function interruptEnrollment(
  id: number,
  input: { status: 'DEFERRED' | 'WITHDRAWN'; effectiveDate: string }
) {
  const response = await apiClient.post<StudentEnrollment>(
    `/student-enrollments/${id}/interrupt`,
    input
  )
  return response.data
}

export async function reconcileEnrollment(
  id: number,
  input: { schoolClassId: number; effectiveDate: string }
) {
  const response = await apiClient.post<StudentEnrollment>(
    `/student-enrollments/${id}/reconcile`,
    input
  )
  return response.data
}

export async function resolveProgressionReview(
  id: number,
  input: { action: 'UPHOLD' | 'REVERSE'; reason: string }
) {
  const response = await apiClient.post(
    `/progression-reviews/${id}/resolve`,
    input
  )
  return response.data
}

export async function reenrollStudent(
  id: number,
  input: StudentEnrollmentInput
) {
  const response = await apiClient.post<StudentEnrollment>(
    `/student-enrollments/${id}/re-enroll`,
    input
  )
  return response.data
}

export async function setEnrollmentRepresentative(
  id: number,
  assigned: boolean
) {
  const response = await apiClient.post<StudentEnrollment>(
    `/student-enrollments/${id}/representative`,
    { assigned }
  )
  return response.data
}

export async function getEnrollmentHistory(id: number) {
  const response = await apiClient.get<EnrollmentHistory>(
    `/student-enrollments/${id}/history`
  )
  return response.data
}

type BulkEnrollmentRow = {
  studentId: number
  studentLabel: string
  status: 'VALID' | 'CREATED' | 'SKIPPED' | 'FAILED'
  enrollmentId?: number
  message?: string
}

export type BulkEnrollmentReport = {
  dryRun: boolean
  total: number
  valid: number
  created: number
  skipped: number
  failed: number
  rows: BulkEnrollmentRow[]
}

export async function bulkEnrollStudents(input: BulkEnrollmentInput) {
  const response = await apiClient.post<BulkEnrollmentReport>(
    '/student-enrollments/bulk',
    input
  )
  return response.data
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
