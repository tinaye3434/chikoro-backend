import { parsePositiveInt } from '@/lib/list-search'

export type BulkEnrollmentSearch = {
  schoolId?: number
  academicYearId?: number
  programmeId?: number
  studyYear?: number
  enrollmentDate?: string
}

export function parseBulkEnrollmentSearch(
  search: Record<string, unknown>
): BulkEnrollmentSearch {
  const date =
    typeof search.enrollmentDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(search.enrollmentDate)
      ? search.enrollmentDate
      : undefined
  return {
    schoolId: parsePositiveInt(search.schoolId),
    academicYearId: parsePositiveInt(search.academicYearId),
    programmeId: parsePositiveInt(search.programmeId),
    studyYear: parsePositiveInt(search.studyYear),
    enrollmentDate: date,
  }
}
