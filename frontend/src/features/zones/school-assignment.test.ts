import { describe, expect, it } from 'vitest'
import type { School } from '@/api/schools'
import { assignableSchools, schoolOptionLabel } from './school-assignment'

function school(
  id: number,
  name: string,
  zone: { id: number; label: string } | null
): School {
  return {
    id,
    resource: 'schools',
    fields: {
      name,
      email: null,
      phoneNumber: null,
      address: null,
      status: 'ACTIVE',
      zone,
    },
    audit: {
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      active: true,
    },
  }
}

describe('assignableSchools', () => {
  const north = { id: 3, label: 'North Zone' }
  const south = { id: 4, label: 'South Zone' }
  const schools = [
    school(1, 'Campus North', north),
    school(2, 'Campus South', south),
    school(3, 'Campus Unscoped', null),
  ]

  it('drops the schools already in this zone and keeps the rest', () => {
    expect(assignableSchools(schools, north.id).map((s) => s.id)).toEqual([
      2, 3,
    ])
  })

  it('offers an unscoped school to every zone', () => {
    expect(assignableSchools(schools, south.id).map((s) => s.id)).toEqual([
      1, 3,
    ])
    expect(assignableSchools(schools, 999).map((s) => s.id)).toEqual([1, 2, 3])
  })

  it('offers nothing when the page is empty', () => {
    expect(assignableSchools([], north.id)).toEqual([])
  })
})

describe('schoolOptionLabel', () => {
  it('names the zone a school currently belongs to', () => {
    expect(
      schoolOptionLabel(
        school(1, 'Campus North', { id: 3, label: 'North Zone' })
      )
    ).toBe('Campus North · North Zone')
  })

  it('says so when the school has no zone yet', () => {
    expect(schoolOptionLabel(school(2, 'Campus Unscoped', null))).toBe(
      'Campus Unscoped · no zone'
    )
  })
})
