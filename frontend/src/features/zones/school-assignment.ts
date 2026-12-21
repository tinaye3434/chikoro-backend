import type { School } from '@/api/schools'

/**
 * The pure half of the "Schools in this zone" dialog (decision D21): which of a
 * page of schools may still be offered for assignment, and how one is labelled.
 * Kept out of the component so `school-assignment.test.ts` can cover both.
 */

/** A school already in this zone is not a candidate; one in another zone is (it moves). */
export function assignableSchools(schools: School[], zoneId: number): School[] {
  return schools.filter((school) => school.fields.zone?.id !== zoneId)
}

/** `Name · Zone`, so a move across zones is visible before the click. */
export function schoolOptionLabel(school: School): string {
  const zone = school.fields.zone?.label
  return `${school.fields.name} · ${zone ?? 'no zone'}`
}
