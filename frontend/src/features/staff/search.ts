import { STAFF_TYPES, type StaffType } from '@/api/staff'
import {
  normalizeSort,
  parsePage,
  parsePageSize,
  parsePositiveInt,
} from '@/lib/list-search'

export type StaffSearch = {
  page: number
  size: number
  sort: string
  schoolId?: number
  staffType?: StaffType
}

/**
 * The frontend half of `StaffController.sortableFields()`: the base allow-list
 * (`id`, `createdAt`, `updatedAt`) plus `firstName`, `lastName`, `email` and
 * `type`.
 */
export const STAFF_SORT_FIELDS = [
  'id',
  'createdAt',
  'updatedAt',
  'firstName',
  'lastName',
  'email',
  'type',
] as const

export const STAFF_DEFAULT_SORT = 'lastName,asc'
export const STAFF_DEFAULT_PAGE_SIZE = 20

/**
 * `?staffType=` is the backend's own enum: anything else is dropped here, because
 * `StaffController` answers an unknown value with a `400` rather than an empty page.
 */
export function parseStaffType(value: unknown): StaffType | undefined {
  return typeof value === 'string' &&
    (STAFF_TYPES as readonly string[]).includes(value)
    ? (value as StaffType)
    : undefined
}

/**
 * `validateSearch` for `/people/staff`. Lives here (not in the route file) so the
 * clamping rules are covered by `search.test.ts`.
 */
export function parseStaffSearch(search: Record<string, unknown>): StaffSearch {
  return {
    page: parsePage(search.page),
    size: parsePageSize(search.size, STAFF_DEFAULT_PAGE_SIZE),
    sort: normalizeSort(search.sort, STAFF_SORT_FIELDS, STAFF_DEFAULT_SORT),
    schoolId: parsePositiveInt(search.schoolId),
    staffType: parseStaffType(search.staffType),
  }
}
