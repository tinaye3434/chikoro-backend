import axios from 'axios'
import type { ApiError } from './types'

export const apiClient = axios.create({
  baseURL: '/api',
  // The session cookie is HttpOnly, so the browser must send it, and axios reads the
  // XSRF-TOKEN cookie and echoes it as X-XSRF-TOKEN by itself.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export type NormalizedApiError = {
  status?: number
  message: string
  fieldErrors: Record<string, string>
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (!axios.isAxiosError<ApiError>(error)) {
    return {
      message:
        error instanceof Error ? error.message : 'An unexpected error occurred',
      fieldErrors: {},
    }
  }

  const payload = error.response?.data
  const apiMessage = payload?.message
  if (apiMessage && typeof apiMessage === 'object') {
    return {
      status: error.response?.status,
      message: 'Please correct the highlighted fields.',
      fieldErrors: apiMessage,
    }
  }

  return {
    status: error.response?.status,
    message:
      typeof apiMessage === 'string'
        ? apiMessage
        : error.message || 'The request could not be completed',
    fieldErrors: {},
  }
}
