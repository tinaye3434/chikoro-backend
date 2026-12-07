import { AxiosError, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'
import { normalizeApiError } from './client'
import type { ApiError } from './types'

function axiosError(data: ApiError) {
  return new AxiosError('Request failed', '400', undefined, undefined, {
    data,
    status: data.status,
    statusText: data.error,
    headers: {},
    config: { headers: {} },
  } as AxiosResponse<ApiError>)
}

describe('normalizeApiError', () => {
  it('normalizes a backend message', () => {
    const result = normalizeApiError(
      axiosError({
        timestamp: '',
        status: 409,
        error: 'Conflict',
        message: 'Student email already exists',
        path: '/api/students',
      })
    )
    expect(result).toMatchObject({
      status: 409,
      message: 'Student email already exists',
      fieldErrors: {},
    })
  })

  it('extracts backend field errors', () => {
    const result = normalizeApiError(
      axiosError({
        timestamp: '',
        status: 400,
        error: 'Bad Request',
        message: { email: 'must be a well-formed email address' },
        path: '/api/students',
      })
    )
    expect(result.fieldErrors).toEqual({
      email: 'must be a well-formed email address',
    })
  })
})
