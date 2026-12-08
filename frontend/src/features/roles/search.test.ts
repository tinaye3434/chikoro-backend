import { describe, expect, it } from 'vitest'
import {
  parseRoleSearch,
  ROLE_DEFAULT_PAGE_SIZE,
  ROLE_DEFAULT_SORT,
} from '@/features/roles/search'

describe('parseRoleSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseRoleSearch({})).toEqual({
      page: 0,
      size: ROLE_DEFAULT_PAGE_SIZE,
      sort: ROLE_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseRoleSearch({ page: '1', size: '100', sort: 'name,desc' })
    ).toEqual({ page: 1, size: 100, sort: 'name,desc' })
  })

  it('clamps a non-numeric page and an off-list size', () => {
    expect(parseRoleSearch({ page: 'abc', size: '15' })).toMatchObject({
      page: 0,
      size: ROLE_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the base sortable fields', () => {
    expect(parseRoleSearch({ sort: 'updatedAt,desc' }).sort).toBe(
      'updatedAt,desc'
    )
  })

  it('rejects a sort the backend would refuse', () => {
    expect(parseRoleSearch({ sort: 'username,asc' })).toMatchObject({
      sort: ROLE_DEFAULT_SORT,
    })
    expect(parseRoleSearch({ sort: 'name,up' })).toMatchObject({
      sort: ROLE_DEFAULT_SORT,
    })
  })
})
