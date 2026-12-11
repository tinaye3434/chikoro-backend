import { formatIsoDate } from '@/lib/dates'
import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

type LookupParams = {
  /** Backend sort, e.g. `name,asc`; dotted keys (`course.name`) are allowed. */
  sort: string
  /** `fields` key used as the option label; ignored when `label` is given. */
  labelField?: string
  /** Composite label built from several `fields` keys. */
  label?: (fields: Record<string, unknown>) => string
  /** Option lists are capped by the API (100 max). */
  size?: number
  /**
   * Backend filters (`schoolId`, `academicYearId`, …). An option list that names
   * a parent can be scoped to it instead of offering every row in the country.
   */
  filters?: Record<string, number | string | undefined>
  /**
   * Extra fields copied onto the option, for a caller that needs more than
   * `id`/`label` — the billing run filters class years by the term's academic
   * year, and a term option only carries its name. The loader that uses this
   * narrows the result to its own option type.
   */
  detail?: (fields: Record<string, unknown>) => Record<string, unknown>
}

/**
 * Fetches the first page of a resource and maps it to `{ id, label }` pairs for
 * `Select` options. Option loaders are shared across modules — keep them here,
 * not in a per-resource `api/*.ts` file.
 */
async function listOptions(
  path: string,
  { sort, labelField = 'id', label, size = 100, filters, detail }: LookupParams
): Promise<Reference[]> {
  const response = await apiClient.get<
    SpringPage<ResourceResponse<Record<string, unknown>>>
  >(path, { params: { page: 0, size, sort, ...filters } })
  return response.data.content.map((item) => ({
    id: item.id,
    label: label
      ? label(item.fields)
      : String(item.fields[labelField] ?? `${labelField} ${item.id}`),
    ...(detail?.(item.fields) ?? {}),
  }))
}

/**
 * School options for `Select`s, sorted by name. Named `…Options` so it cannot be
 * confused with `api/schools.ts#listSchools` (the pageable resource list).
 */
export function listSchoolOptions(): Promise<Reference[]> {
  return listOptions('/schools', { sort: 'name,asc', labelField: 'name' })
}

/** Zone options for `Select`s, sorted by name; a school names its zone by bare id. */
export function listZoneOptions(): Promise<Reference[]> {
  return listOptions('/zones', { sort: 'name,asc', labelField: 'name' })
}

/** User options for `Select`s, sorted by username. */
export function listUserOptions(): Promise<Reference[]> {
  return listOptions('/users', { sort: 'username,asc', labelField: 'username' })
}

/** Role options for `Select`s, sorted by name; also the user form's role picker. */
export function listRoleOptions(): Promise<Reference[]> {
  return listOptions('/roles', { sort: 'name,asc', labelField: 'name' })
}

/** Academic year options for `Select`s, newest first. */
export function listAcademicYearOptions(): Promise<Reference[]> {
  return listOptions('/academic-years', {
    sort: 'startDate,desc',
    labelField: 'name',
  })
}

/** Programme options for `Select`s, sorted by code. */
export function listProgrammeOptions(): Promise<Reference[]> {
  return listOptions('/programmes', { sort: 'code,asc', labelField: 'name' })
}

/** School-class options for `Select`s, sorted by name. */
export function listSchoolClassOptions(): Promise<Reference[]> {
  return listOptions('/school-classes', {
    sort: 'name,asc',
    labelField: 'name',
  })
}

/** Course options for `Select`s, sorted by name. */
export function listCourseOptions(): Promise<Reference[]> {
  return listOptions('/courses', { sort: 'name,asc', labelField: 'name' })
}

/** Staff options for `Select`s, sorted by last name; label is `First Last`. */
export function listStaffOptions(): Promise<Reference[]> {
  return listOptions('/staff', {
    sort: 'lastName,asc',
    label: (fields) => `${fields.firstName} ${fields.lastName}`,
    // Only a teaching row may be assigned to a class course (D20), so the offering
    // form is offered the lecturers instead of every accountant on the campus.
    filters: { staffType: 'LECTURER' },
  })
}

/**
 * Student options for `Select`s, sorted by student number; label is
 * `Student number · First Last`.
 */
export function listStudentOptions(): Promise<Reference[]> {
  return listOptions('/students', {
    sort: 'studentNumber,asc',
    label: (fields) =>
      `${fields.studentNumber} · ${fields.firstName} ${fields.surname}`,
  })
}

/** The `Reference` label only carries the class name; the option adds the year and study year. */
function classYearLabel(fields: Record<string, unknown>): string {
  const schoolClass = fields.schoolClass as Reference
  const academicYear = fields.academicYear as Reference
  return `${schoolClass.label} · ${academicYear.label} (study year ${fields.studyYear})`
}

/** Class-academic-year options, sorted by study year. */
export function listClassYearOptions(): Promise<Reference[]> {
  return listOptions('/class-academic-years', {
    sort: 'studyYear,asc',
    label: classYearLabel,
  })
}

/**
 * The same list scoped to one campus and one academic year. A billing run bills
 * one campus (D19) and only the classes of the term's own academic year, so
 * offering every class in the country — or a class of another year — would be
 * noise the server then has to refuse.
 */
export function listClassYearOptionsForSchool(
  schoolId: number,
  academicYearId: number
): Promise<Reference[]> {
  return listOptions('/class-academic-years', {
    sort: 'studyYear,asc',
    label: classYearLabel,
    filters: { schoolId, academicYearId },
  })
}

/** A term option that also carries the academic year it belongs to. */
export type TermOption = Reference & { academicYearId: number }

/**
 * Term options, newest first; the backend `Reference` label is only the term
 * name, so the option adds the academic year it belongs to — and keeps its id,
 * because a billing run ticks the classes of that year.
 */
export async function listTermOptions(): Promise<TermOption[]> {
  const options = await listOptions('/terms', {
    sort: 'startDate,desc',
    label: (fields) => {
      const academicYear = fields.academicYear as Reference
      return `${academicYear.label} · ${fields.name}`
    },
    detail: (fields) => ({
      academicYearId: (fields.academicYear as Reference).id,
    }),
  })
  // `detail` adds `academicYearId`; `listOptions` is typed on a bare reference.
  return options as TermOption[]
}

/**
 * Class-course options sorted by course name. The `classAcademicYear` reference
 * only carries the class name, so the option adds the course it is taught for.
 */
export function listClassCourseOptions(): Promise<Reference[]> {
  return listOptions('/class-courses', {
    sort: 'course.name,asc',
    label: (fields) => {
      const course = fields.course as Reference
      const classAcademicYear = fields.classAcademicYear as Reference
      return `${course.label} · ${classAcademicYear.label}`
    },
  })
}

/**
 * Attendance-session options, newest first; label is `date · course · term`.
 * Shared by the record form and the records facet, because a record cannot
 * name its session — it only stores `attendanceSessionId`.
 */
export function listAttendanceSessionOptions(): Promise<Reference[]> {
  return listOptions('/attendance-sessions', {
    sort: 'sessionDate,desc',
    label: (fields) => {
      const classCourse = fields.classCourse as Reference
      const term = fields.term as Reference
      return `${formatIsoDate(String(fields.sessionDate))} · ${classCourse.label} · ${term.label}`
    },
  })
}

/**
 * Fee-type options for `Select`s and facets, sorted by code; label is
 * `CODE · Name`. A fee structure stores only `feeTypeId`, so this loader is the
 * only place that can name the fee type it charges for.
 */
export function listFeeTypeOptions(): Promise<Reference[]> {
  return listOptions('/fee-types', {
    sort: 'code,asc',
    label: (fields) => `${fields.code} · ${fields.name}`,
  })
}
