import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** Internal shape; `ClassCourse` is the public type consumers import. */
type ClassCourseFields = {
  schoolClass: Reference
  term: Reference
  course: Reference
  lecturer: Reference
}

export type ClassCourse = ResourceResponse<ClassCourseFields>

/**
 * One offering per (class, course) — a duplicate is a `409` (D24: an offering
 * is one course taught to one class). The lecturer must belong to the same
 * school as the class (`400`).
 */
export type ClassCourseInput = {
  schoolClassId: number
  termId: number
  courseId: number
  lecturerId: number
}

/**
 * `/api/class-courses` filters on `schoolId` (via the class), `classCourseId`
 * (row id), `schoolClassId`, `courseId` and `lecturerId`.
 */
export type ClassCourseListParams = {
  page: number
  size: number
  sort: string
  schoolClassId?: number
  termId?: number
  courseId?: number
  lecturerId?: number
}

export async function listClassCourses(params: ClassCourseListParams) {
  const response = await apiClient.get<SpringPage<ClassCourse>>(
    '/class-courses',
    { params }
  )
  return response.data
}

export async function createClassCourse(input: ClassCourseInput) {
  const response = await apiClient.post<ClassCourse>('/class-courses', input)
  return response.data
}

export async function updateClassCourse(id: number, input: ClassCourseInput) {
  const response = await apiClient.put<ClassCourse>(
    `/class-courses/${id}`,
    input
  )
  return response.data
}

export async function deleteClassCourse(id: number) {
  await apiClient.delete(`/class-courses/${id}`)
}
