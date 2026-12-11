import { describe, expect, it } from 'vitest'
import { SCHOOL_STATUSES } from '@/api/schools'
import { SCHOOL_STATUS_LABELS, schoolSchema } from './schema'

const valid = {
  name: 'Demo Campus',
  email: 'campus@example.com',
  phoneNumber: '',
  address: '',
  status: 'ACTIVE' as const,
  zoneId: 3,
}

describe('SCHOOL_STATUS_LABELS', () => {
  it('words every status in the one list, and nothing else', () => {
    expect(Object.keys(SCHOOL_STATUS_LABELS)).toEqual([...SCHOOL_STATUSES])
    expect(
      SCHOOL_STATUSES.map((status) => SCHOOL_STATUS_LABELS[status])
    ).toEqual(['Active', 'Inactive'])
  })
})

describe('schoolSchema', () => {
  it('accepts a school with a zone and one without', () => {
    expect(schoolSchema.safeParse(valid).success).toBe(true)
    // `zoneId` is optional on the wire: the service fills in a zonal administrator's zone.
    expect(schoolSchema.safeParse({ ...valid, zoneId: null }).success).toBe(
      true
    )
  })

  it('rejects a zone id the server would answer 400 for', () => {
    expect(schoolSchema.safeParse({ ...valid, zoneId: 0 }).success).toBe(false)
    expect(schoolSchema.safeParse({ ...valid, zoneId: -2 }).success).toBe(false)
    expect(schoolSchema.safeParse({ ...valid, zoneId: '3' }).success).toBe(
      false
    )
  })

  it('keeps the name required and tolerates a blank email', () => {
    expect(schoolSchema.safeParse({ ...valid, name: '  ' }).success).toBe(false)
    expect(schoolSchema.safeParse({ ...valid, email: '' }).success).toBe(true)
    expect(schoolSchema.safeParse({ ...valid, email: 'nope' }).success).toBe(
      false
    )
  })

  it('rejects an unknown status', () => {
    expect(schoolSchema.safeParse({ ...valid, status: 'CLOSED' }).success).toBe(
      false
    )
  })
})
