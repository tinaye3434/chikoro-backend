import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

/** `StatusEnum` on the backend; `schools.status` is never null. */
export const SCHOOL_STATUSES = ['ACTIVE', 'INACTIVE'] as const
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number]

/** Internal shape; `School` is the public type consumers import. */
type SchoolFields = {
  name: string
  email: string | null
  phoneNumber: string | null
  address: string | null
  status: SchoolStatus
  /**
   * The zonal office that supervises this school (decision D12). `null` until a zonal
   * administrator scopes a row created before `zones` existed.
   */
  zone: Reference | null
}

export type School = ResourceResponse<SchoolFields>

export type SchoolInput = {
  name: string
  email: string
  phoneNumber: string
  address: string
  /**
   * Optional on the wire: a new school is created `ACTIVE`
   * (`DomainSupport.statusOrDefault`), and an edit that omits it keeps the stored status. The
   * form shows the field only when editing.
   */
  status?: SchoolStatus
  /**
   * The zone is written as a bare id, the read carries a `Reference` (like
   * `StudentRequest.schoolId`). `null` means "no zone named": a zonal administrator's own
   * zone is filled in by `SchoolService`, and an edit keeps the stored zone.
   */
  zoneId: number | null
}

/**
 * `/api/schools` declares one filter, `zoneId` (decision D21), so the "Schools in
 * this zone" dialog reads exactly one zone's members; paging and sorting as ever.
 */
export type SchoolListParams = {
  page: number
  size: number
  sort: string
  zoneId?: number
}

export async function listSchools(params: SchoolListParams) {
  const response = await apiClient.get<SpringPage<School>>('/schools', {
    params,
  })
  return response.data
}

export async function createSchool(input: SchoolInput) {
  const response = await apiClient.post<School>('/schools', input)
  return response.data
}

export async function updateSchool(id: number, input: SchoolInput) {
  const response = await apiClient.put<School>(`/schools/${id}`, input)
  return response.data
}

export async function deleteSchool(id: number) {
  await apiClient.delete(`/schools/${id}`)
}
