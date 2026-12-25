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
}

/**
 * Fetches the first page of a resource and maps it to `{ id, label }` pairs for
 * `Select` options. Option loaders are shared across modules — keep them here,
 * not in a per-resource `api/*.ts` file.
 */
async function listOptions(
  path: string,
  { sort, labelField = 'id', label, size = 100, filters }: LookupParams
): Promise<Reference[]> {
  const response = await apiClient.get<
    SpringPage<ResourceResponse<Record<string, unknown>>>
  >(path, { params: { page: 0, size, sort, ...filters } })
  return response.data.content.map((item) => ({
    id: item.id,
    label: label
      ? label(item.fields)
      : String(item.fields[labelField] ?? `${labelField} ${item.id}`),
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

/** Student options narrowed to the campus of a combined enrollment run. */
export function listStudentOptionsForSchool(
  schoolId: number
): Promise<Reference[]> {
  return listOptions('/students', {
    sort: 'studentNumber,asc',
    label: (fields) =>
      `${fields.studentNumber} Â· ${fields.firstName} ${fields.surname}`,
    filters: { schoolId },
  })
}

/** Annual records used for result entry, keeping historical and current years selectable. */
export function listStudentEnrollmentYearOptions(): Promise<Reference[]> {
  return listOptions('/student-enrollments/years', {
    sort: 'enrollmentDate,desc',
    label: (fields) => {
      const student = fields.student as Reference
      const year = fields.academicYear as Reference
      return `${student.label} · ${year.label}`
    },
  })
}

/**
 * The classes of one campus. A billing run bills one campus (D19), so offering
 * every class in the country would be noise the server then has to refuse.
 */
export function listClassOptionsForSchool(
  schoolId: number
): Promise<Reference[]> {
  return listOptions('/school-classes', {
    sort: 'name,asc',
    labelField: 'name',
    filters: { schoolId },
  })
}

/** All class options for senior offices. The server enforces campus scope on writes. */
export function listAllClassOptions(): Promise<Reference[]> {
  return listOptions('/school-classes', {
    sort: 'name,asc',
    labelField: 'name',
  })
}

/**
 * Term options, newest first; the backend `Reference` label is only the term
 * name, so the option adds the academic year it belongs to.
 */
export function listTermOptions(): Promise<Reference[]> {
  return listOptions('/terms', {
    sort: 'startDate,desc',
    label: (fields) => {
      const academicYear = fields.academicYear as Reference
      return `${academicYear.label} · ${fields.name}`
    },
  })
}

/**
 * Class-course options sorted by course name. The `schoolClass` reference only
 * carries the class name, so the option adds the course it is taught for.
 */
export function listClassCourseOptions(): Promise<Reference[]> {
  return listOptions('/class-courses', {
    sort: 'course.name,asc',
    label: (fields) => {
      const course = fields.course as Reference
      const schoolClass = fields.schoolClass as Reference
      return `${course.label} · ${schoolClass.label}`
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
