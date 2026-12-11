import { describe, expect, it } from 'vitest'
import { ROLE_LABELS, ROLE_NAMES } from '@/api/auth'
import { roleSchema } from '@/features/roles/schema'

describe('ROLE_LABELS', () => {
  it('words every role in the one list, and nothing else', () => {
    expect(Object.keys(ROLE_LABELS)).toEqual([...ROLE_NAMES])
    expect(ROLE_NAMES.map((name) => ROLE_LABELS[name])).toEqual([
      'Super administrator',
      'National administrator',
      'Zonal administrator',
      'School administrator',
      'Lecturer',
      'Class representative',
      'Student',
    ])
  })
})

describe('ROLE_NAMES', () => {
  it('lists the break-glass account and the three offices before the school people', () => {
    expect(ROLE_NAMES.slice(0, 4)).toEqual([
      'SUPER_ADMIN',
      'NATIONAL_ADMIN',
      'ZONAL_ADMIN',
      'SCHOOL_ADMIN',
    ])
    expect(ROLE_NAMES.slice(4)).toEqual(['LECTURER', 'CLASS_REP', 'STUDENT'])
  })

  it('no longer knows the retired guardian role', () => {
    expect(ROLE_NAMES).not.toContain('GUARDIAN')
  })
})

describe('roleSchema', () => {
  it('accepts each canonical name (`enums/RoleEnum.java`)', () => {
    for (const name of ROLE_NAMES) {
      expect(roleSchema.safeParse({ name }).success).toBe(true)
    }
  })

  it('rejects a name the server would answer 400 for', () => {
    expect(roleSchema.safeParse({ name: 'TEACHER' }).success).toBe(false)
    expect(roleSchema.safeParse({ name: 'GUARDIAN' }).success).toBe(false)
    expect(roleSchema.safeParse({ name: 'admin' }).success).toBe(false)
    expect(roleSchema.safeParse({}).success).toBe(false)
  })
})
