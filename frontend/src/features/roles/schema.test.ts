import { describe, expect, it } from 'vitest'
import { ROLE_LABELS, ROLE_NAMES } from '@/api/auth'
import { roleSchema } from '@/features/roles/schema'

describe('ROLE_LABELS', () => {
  it('words every role in the one list, and nothing else', () => {
    expect(Object.keys(ROLE_LABELS)).toEqual([...ROLE_NAMES])
    expect(ROLE_NAMES.map((name) => ROLE_LABELS[name])).toEqual([
      'Administrator',
      'Lecturer',
      'Student',
      'Guardian',
    ])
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
    expect(roleSchema.safeParse({ name: 'admin' }).success).toBe(false)
    expect(roleSchema.safeParse({}).success).toBe(false)
  })
})
