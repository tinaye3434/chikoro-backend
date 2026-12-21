import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/**
 * `StaffType` on the backend (decision D20): the job a `staff` row describes.
 * Declared as a value array like every other enum in `src/api/`, so the union,
 * the labels, the form and the facet all read from this one list.
 */
export const STAFF_TYPES = [
  'LECTURER',
  'ADMINISTRATOR',
  'ACCOUNTANT',
  'LIBRARIAN',
  'SUPPORT',
] as const

export type StaffType = (typeof STAFF_TYPES)[number]

/** UI wording for `StaffType`; the API value is the bare enum name. */
export const STAFF_TYPE_LABELS: Record<StaffType, string> = {
  LECTURER: 'Lecturer',
  ADMINISTRATOR: 'Administrator',
  ACCOUNTANT: 'Accountant',
  LIBRARIAN: 'Librarian',
  SUPPORT: 'Support',
}

/** `Staff.gender` is a nullable single character on the backend. */
export const STAFF_GENDERS = ['M', 'F'] as const
export type StaffGender = (typeof STAFF_GENDERS)[number]

/** Internal shape; `Staff` is the public type consumers import. */
type StaffFields = {
  firstName: string
  lastName: string
  gender: StaffGender | null
  email: string
  phoneNumber: string | null
  type: StaffType
  user: Reference
  school: Reference
}

export type Staff = ResourceResponse<StaffFields>

/**
 * `email` is lower-cased on save and one user maps to at most one staff member
 * (409 via `StaffService`). `type` is required: a new row is never silently a
 * lecturer. `userId` is the account the person signs in with: optional since
 * D22, because the server provisions one from the two names when it is left
 * out and keeps the person's existing account on update. The form never sends it.
 */
export type StaffInput = {
  firstName: string
  lastName: string
  gender: StaffGender | null
  email: string
  phoneNumber: string
  type: StaffType
  userId?: number
  schoolId: number
}

/** `/api/staff` filters on `schoolId` and `staffType`. */
export type StaffListParams = {
  page: number
  size: number
  sort: string
  schoolId?: number
  staffType?: StaffType
}

export async function listStaff(params: StaffListParams) {
  const response = await apiClient.get<SpringPage<Staff>>('/staff', { params })
  return response.data
}

export async function createStaff(input: StaffInput) {
  const response = await apiClient.post<Staff>('/staff', input)
  return response.data
}

export async function updateStaff(id: number, input: StaffInput) {
  const response = await apiClient.put<Staff>(`/staff/${id}`, input)
  return response.data
}

export async function deleteStaff(id: number) {
  await apiClient.delete(`/staff/${id}`)
}
