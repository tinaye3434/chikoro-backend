export type Reference = {
  id: number
  label: string
}

export type Audit = {
  createdAt: string
  updatedAt: string
  active: boolean
}

export type ResourceResponse<TFields extends Record<string, unknown>> = {
  id: number
  resource: string
  fields: TFields
  audit: Audit
}

export type SpringPage<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
  empty: boolean
}

export type ApiError = {
  timestamp: string
  status: number
  error: string
  message: string | Record<string, string>
  path: string
}
