import { apiClient } from './client'
import type { Reference, ResourceResponse, SpringPage } from './types'

type LookupParams = {
  /** Backend sort, e.g. `name,asc`. */
  sort: string
  /** `fields` key used as the option label. */
  labelField: string
  /** Option lists are capped by the API (100 max). */
  size?: number
}

/**
 * Fetches the first page of a resource and maps it to `{ id, label }` pairs for
 * `Select` options. Option loaders are shared across modules — keep them here,
 * not in a per-resource `api/*.ts` file.
 */
async function listOptions(
  path: string,
  { sort, labelField, size = 100 }: LookupParams
): Promise<Reference[]> {
  const response = await apiClient.get<
    SpringPage<ResourceResponse<Record<string, unknown>>>
  >(path, { params: { page: 0, size, sort } })
  return response.data.content.map((item) => ({
    id: item.id,
    label: String(item.fields[labelField] ?? `${labelField} ${item.id}`),
  }))
}

/**
 * School options for `Select`s, sorted by name. Named `…Options` so it cannot be
 * confused with `api/schools.ts#listSchools` (the pageable resource list).
 */
export function listSchoolOptions(): Promise<Reference[]> {
  return listOptions('/schools', { sort: 'name,asc', labelField: 'name' })
}

/** User options for `Select`s, sorted by username. */
export function listUserOptions(): Promise<Reference[]> {
  return listOptions('/users', { sort: 'username,asc', labelField: 'username' })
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
