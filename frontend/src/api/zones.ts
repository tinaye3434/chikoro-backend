import { apiClient } from './client'
import type { School } from './schools'
import type { ResourceResponse, SpringPage } from './types'

/** `StatusEnum` on the backend; `zones.status` is never null. */
export const ZONE_STATUSES = ['ACTIVE', 'INACTIVE'] as const
export type ZoneStatus = (typeof ZONE_STATUSES)[number]

/** Internal shape; `Zone` is the public type consumers import. */
type ZoneFields = {
  name: string
  email: string | null
  phoneNumber: string | null
  address: string | null
  status: ZoneStatus
}

export type Zone = ResourceResponse<ZoneFields>

export type ZoneInput = {
  name: string
  email: string
  phoneNumber: string
  address: string
  /**
   * Optional on the wire: a new zone is created `ACTIVE`
   * (`DomainSupport.statusOrDefault`), and an edit that omits it keeps the stored
   * status. The form shows the field only when editing.
   */
  status?: ZoneStatus
}

/** `/api/zones` declares no filters: every zone is national (D12). */
export type ZoneListParams = {
  page: number
  size: number
  sort: string
}

export async function listZones(params: ZoneListParams) {
  const response = await apiClient.get<SpringPage<Zone>>('/zones', { params })
  return response.data
}

export async function createZone(input: ZoneInput) {
  const response = await apiClient.post<Zone>('/zones', input)
  return response.data
}

export async function updateZone(id: number, input: ZoneInput) {
  const response = await apiClient.put<Zone>(`/zones/${id}`, input)
  return response.data
}

export async function deleteZone(id: number) {
  await apiClient.delete(`/zones/${id}`)
}

/**
 * `PUT /api/zones/{zoneId}/schools/{schoolId}` (decision D21): a body-less,
 * idempotent command that puts a school in a zone and answers with the updated
 * school. The national office and the zonal office share it (`zone-schools:write`).
 */
export async function assignSchoolToZone(zoneId: number, schoolId: number) {
  const response = await apiClient.put<School>(
    `/zones/${zoneId}/schools/${schoolId}`
  )
  return response.data
}
