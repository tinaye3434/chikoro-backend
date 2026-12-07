import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

export type StudentFields = {
  firstName: string
  surname: string
  email: string
  studentNumber: string
  address: string | null
  phoneNumber: string | null
  school: Reference
  user: Reference
}

export type Student = ResourceResponse<StudentFields>

export type StudentInput = {
  firstName: string
  surname: string
  email: string
  address: string
  phoneNumber: string
  schoolId: number
  userId: number
}

export type StudentListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
}

export async function listStudents(params: StudentListParams) {
  const response = await apiClient.get<SpringPage<Student>>('/students', {
    params,
  })
  return response.data
}

export async function getStudent(id: number) {
  const response = await apiClient.get<Student>(`/students/${id}`)
  return response.data
}

export async function createStudent(input: StudentInput) {
  const response = await apiClient.post<Student>('/students', input)
  return response.data
}

export async function updateStudent(id: number, input: StudentInput) {
  const response = await apiClient.put<Student>(`/students/${id}`, input)
  return response.data
}

export async function deleteStudent(id: number) {
  await apiClient.delete(`/students/${id}`)
}

export type OptionResource = ResourceResponse<Record<string, unknown>>

export async function listSchools() {
  const response = await apiClient.get<SpringPage<OptionResource>>('/schools', {
    params: { page: 0, size: 100, sort: 'name,asc' },
  })
  return response.data.content.map((item) => ({
    id: item.id,
    label: String(item.fields.name ?? `School ${item.id}`),
  }))
}

export async function listUsers() {
  const response = await apiClient.get<SpringPage<OptionResource>>('/users', {
    params: { page: 0, size: 100, sort: 'username,asc' },
  })
  return response.data.content.map((item) => ({
    id: item.id,
    label: String(item.fields.username ?? `User ${item.id}`),
  }))
}
