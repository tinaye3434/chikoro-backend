import { apiClient } from './client'
import type { ResourceResponse, SpringPage } from './types'

/** Internal shape; `Course` is the public type consumers import. */
type CourseFields = {
  code: string
  name: string
}

export type Course = ResourceResponse<CourseFields>

/** `CourseService` normalises `code` with `trim().toUpperCase()`. */
export type CourseInput = {
  code: string
  name: string
}

/** `/api/courses` declares no filters, so there is no `schoolId`/`status` param. */
export type CourseListParams = {
  page: number
  size: number
  sort: string
}

/** The class-course offerings live in `api/class-courses.ts`. */
export async function listCourses(params: CourseListParams) {
  const response = await apiClient.get<SpringPage<Course>>('/courses', {
    params,
  })
  return response.data
}

export async function createCourse(input: CourseInput) {
  const response = await apiClient.post<Course>('/courses', input)
  return response.data
}

export async function updateCourse(id: number, input: CourseInput) {
  const response = await apiClient.put<Course>(`/courses/${id}`, input)
  return response.data
}

export async function deleteCourse(id: number) {
  await apiClient.delete(`/courses/${id}`)
}
