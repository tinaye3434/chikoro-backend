import { apiClient } from './client'
import type { SpringPage } from './types'

/**
 * The resources the group dashboards count. The values are the REST paths, so a
 * count can never drift from the list endpoint it summarises.
 */
export type CountableResource =
  | 'schools'
  | 'programmes'
  | 'courses'
  | 'academic-years'
  | 'school-classes'
  | 'class-academic-years'
  | 'class-courses'
  | 'students'
  | 'student-enrollments'
  | 'lecturers'
  | 'attendance-sessions'
  | 'attendance-records'
  | 'coursework-results'
  | 'annual-exam-results'
  | 'fee-types'
  | 'fee-structures'
  | 'invoices'
  | 'payments'
  | 'users'
  | 'roles'

/**
 * Filter keys the list endpoints actually honour. Anything else is ignored by
 * the backend, so the dashboards only ever group by one of these.
 */
export type CountFilters = Partial<
  Record<
    | 'schoolId'
    | 'academicYearId'
    | 'schoolClassId'
    | 'classAcademicYearId'
    | 'courseId'
    | 'termId',
    number
  >
>

/**
 * Total rows for a resource. `page=0&size=1` keeps the payload tiny while the
 * envelope still carries `totalElements`; soft-deleted rows are already
 * excluded because every read filters `active = true`.
 */
export async function countResource(
  resource: CountableResource,
  filters: CountFilters = {}
): Promise<number> {
  const response = await apiClient.get<SpringPage<unknown>>(`/${resource}`, {
    params: { ...filters, page: 0, size: 1, sort: 'id,asc' },
  })
  return response.data.totalElements
}
