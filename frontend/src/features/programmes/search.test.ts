import { describe, expect, it } from 'vitest'
import {
  parseProgrammeSearch,
  PROGRAMME_DEFAULT_PAGE_SIZE,
  PROGRAMME_DEFAULT_SORT,
} from '@/features/programmes/search'

describe('parseProgrammeSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseProgrammeSearch({})).toEqual({
      page: 0,
      size: PROGRAMME_DEFAULT_PAGE_SIZE,
      sort: PROGRAMME_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseProgrammeSearch({ page: '2', size: '50', sort: 'code,desc' })
    ).toEqual({ page: 2, size: 50, sort: 'code,desc' })
  })

  it('clamps an invalid page and size', () => {
    expect(parseProgrammeSearch({ page: -1, size: 30 })).toMatchObject({
      page: 0,
      size: PROGRAMME_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the three extra sortable fields', () => {
    expect(parseProgrammeSearch({ sort: 'durationYears,desc' }).sort).toBe(
      'durationYears,desc'
    )
    expect(parseProgrammeSearch({ sort: 'name,asc' }).sort).toBe('name,asc')
    expect(parseProgrammeSearch({ sort: 'createdAt,asc' }).sort).toBe(
      'createdAt,asc'
    )
  })

  it('rejects a sort the backend would refuse', () => {
    // `status` is a schools field; programmes has no such column.
    expect(parseProgrammeSearch({ sort: 'status,asc' })).toMatchObject({
      sort: PROGRAMME_DEFAULT_SORT,
    })
    expect(parseProgrammeSearch({ sort: 'code,sideways' })).toMatchObject({
      sort: PROGRAMME_DEFAULT_SORT,
    })
  })
})
