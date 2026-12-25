import type { RoleName } from './auth'
import { apiClient } from './client'

type DashboardRow = {
  label: string
  detail: string
  attendanceSessionId?: number | null
  count?: number | null
}

type DashboardSection = {
  title: string
  emptyMessage: string
  rows: DashboardRow[]
}

export type RoleDashboard = {
  role: RoleName
  scope: string
  term: { id: number; label: string } | null
  metrics: Array<{ label: string; value: string }>
  sections: DashboardSection[]
}

export async function fetchRoleDashboard(): Promise<RoleDashboard> {
  const response = await apiClient.get<RoleDashboard>('/dashboard')
  return response.data
}
