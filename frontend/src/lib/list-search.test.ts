import { describe, expect, it } from 'vitest'
import {
  normalizeSort,
  parseEnum,
  parseOptionalEnum,
  parseOptionalBoolean,
  parsePage,
  parsePageSize,
  parsePositiveInt,
  sortFromSortingState,
  sortStateFromSort,
} from '@/lib/list-search'

const FIELDS = ['id', 'firstName', 'studentNumber'] as const
const DOTTED_FIELDS = ['id', 'course.name', 'lecturer.lastName'] as const

describe('parsePage', () => {
  it('accepts zero and positive integers', () => {
    expect(parsePage(0)).toBe(0)
    expect(parsePage('3')).toBe(3)
  })

  it('falls back to the first page for anything else', () => {
    expect(parsePage(undefined)).toBe(0)
    expect(parsePage(-1)).toBe(0)
    expect(parsePage(1.5)).toBe(0)
    expect(parsePage('abc')).toBe(0)
  })
})

describe('parsePageSize', () => {
  it('accepts only the allowed page sizes', () => {
    expect(parsePageSize(10)).toBe(10)
    expect(parsePageSize('100')).toBe(100)
  })

  it('falls back for unknown or missing sizes', () => {
    expect(parsePageSize(undefined)).toBe(20)
    expect(parsePageSize(30)).toBe(20)
    expect(parsePageSize(500, 10)).toBe(10)
  })
})

describe('parsePositiveInt', () => {
  it('returns positive integers only', () => {
    expect(parsePositiveInt(4)).toBe(4)
    expect(parsePositiveInt('7')).toBe(7)
  })

  it('returns undefined for absent or invalid values', () => {
    expect(parsePositiveInt(undefined)).toBeUndefined()
    expect(parsePositiveInt('')).toBeUndefined()
    expect(parsePositiveInt(0)).toBeUndefined()
    expect(parsePositiveInt(-2)).toBeUndefined()
    expect(parsePositiveInt('x')).toBeUndefined()
  })
})

describe('parseEnum', () => {
  it('returns the value when allowed and the fallback otherwise', () => {
    expect(parseEnum('asc', ['asc', 'desc'] as const, 'asc')).toBe('asc')
    expect(parseEnum('nope', ['asc', 'desc'] as const, 'desc')).toBe('desc')
    expect(parseEnum(undefined, ['asc', 'desc'] as const, 'desc')).toBe('desc')
  })
})

describe('parseOptionalEnum', () => {
  it('returns the value when allowed', () => {
    expect(parseOptionalEnum('desc', ['asc', 'desc'] as const)).toBe('desc')
  })

  it('returns undefined instead of a fallback for anything else', () => {
    expect(parseOptionalEnum('nope', ['asc', 'desc'] as const)).toBeUndefined()
    expect(
      parseOptionalEnum(undefined, ['asc', 'desc'] as const)
    ).toBeUndefined()
    expect(parseOptionalEnum(1, ['asc', 'desc'] as const)).toBeUndefined()
  })
})

describe('parseOptionalBoolean', () => {
  it('accepts the strings true and false', () => {
    expect(parseOptionalBoolean('true')).toBe(true)
    expect(parseOptionalBoolean('false')).toBe(false)
  })

  it('returns undefined for anything the API would reject', () => {
    expect(parseOptionalBoolean(undefined)).toBeUndefined()
    expect(parseOptionalBoolean('')).toBeUndefined()
    expect(parseOptionalBoolean('maybe')).toBeUndefined()
    expect(parseOptionalBoolean(1)).toBeUndefined()
  })
})

describe('normalizeSort', () => {
  it('keeps allow-listed field and direction', () => {
    expect(normalizeSort('firstName,desc', FIELDS, 'studentNumber,asc')).toBe(
      'firstName,desc'
    )
  })

  it('rejects fields outside the allow-list', () => {
    expect(normalizeSort('password,asc', FIELDS, 'studentNumber,asc')).toBe(
      'studentNumber,asc'
    )
  })

  it('rejects malformed sort strings', () => {
    expect(normalizeSort('firstName', FIELDS, 'id,asc')).toBe('id,asc')
    expect(normalizeSort('firstName,up', FIELDS, 'id,asc')).toBe('id,asc')
    expect(normalizeSort(42, FIELDS, 'id,asc')).toBe('id,asc')
  })

  it('accepts a dotted allow-listed key', () => {
    expect(normalizeSort('course.name,asc', DOTTED_FIELDS, 'id,asc')).toBe(
      'course.name,asc'
    )
    expect(
      normalizeSort('lecturer.lastName,desc', DOTTED_FIELDS, 'id,asc')
    ).toBe('lecturer.lastName,desc')
  })

  it('rejects dotted keys outside the allow-list or malformed paths', () => {
    expect(normalizeSort('school.name,asc', DOTTED_FIELDS, 'id,asc')).toBe(
      'id,asc'
    )
    expect(normalizeSort('course..name,asc', DOTTED_FIELDS, 'id,asc')).toBe(
      'id,asc'
    )
    expect(normalizeSort('course.name,extra,asc', FIELDS, 'id,asc')).toBe(
      'id,asc'
    )
  })
})

describe('sortStateFromSort', () => {
  it('maps a valid sort to a single sorting entry', () => {
    expect(sortStateFromSort('firstName,desc', FIELDS, 'id,asc')).toEqual([
      { id: 'firstName', desc: true },
    ])
  })

  it('uses the fallback when the sort is invalid', () => {
    expect(
      sortStateFromSort('bogus,desc', FIELDS, 'studentNumber,asc')
    ).toEqual([{ id: 'studentNumber', desc: false }])
  })

  it('keeps a dotted key as one sorting entry', () => {
    expect(
      sortStateFromSort('course.name,desc', DOTTED_FIELDS, 'id,asc')
    ).toEqual([{ id: 'course.name', desc: true }])
  })
})

describe('sortFromSortingState', () => {
  it('serialises the first sortable entry', () => {
    expect(
      sortFromSortingState([{ id: 'firstName', desc: true }], FIELDS, 'id,asc')
    ).toBe('firstName,desc')
  })

  it('skips entries that are not sortable', () => {
    expect(
      sortFromSortingState(
        [
          { id: 'actions', desc: false },
          { id: 'studentNumber', desc: true },
        ],
        FIELDS,
        'id,asc'
      )
    ).toBe('studentNumber,desc')
  })

  it('falls back when nothing is sortable', () => {
    expect(sortFromSortingState([], FIELDS, 'studentNumber,asc')).toBe(
      'studentNumber,asc'
    )
    expect(
      sortFromSortingState([{ id: 'actions', desc: false }], FIELDS, 'id,asc')
    ).toBe('id,asc')
  })
})
