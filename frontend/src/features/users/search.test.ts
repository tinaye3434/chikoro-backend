import { describe, expect, it } from 'vitest'
import {
  parseUserSearch,
  USER_DEFAULT_PAGE_SIZE,
  USER_DEFAULT_SORT,
} from '@/features/users/search'

describe('parseUserSearch', () => {
  it('applies defaults for an empty search', () => {
    expect(parseUserSearch({})).toEqual({
      page: 0,
      size: USER_DEFAULT_PAGE_SIZE,
      sort: USER_DEFAULT_SORT,
    })
  })

  it('keeps valid values untouched', () => {
    expect(
      parseUserSearch({ page: '2', size: '50', sort: 'username,desc' })
    ).toEqual({ page: 2, size: 50, sort: 'username,desc' })
  })

  it('clamps an invalid page and size', () => {
    expect(parseUserSearch({ page: -1, size: 30 })).toMatchObject({
      page: 0,
      size: USER_DEFAULT_PAGE_SIZE,
    })
  })

  it('accepts the base sortable fields', () => {
    expect(parseUserSearch({ sort: 'createdAt,desc' }).sort).toBe(
      'createdAt,desc'
    )
    expect(parseUserSearch({ sort: 'id,asc' }).sort).toBe('id,asc')
  })

  it('rejects a sort the backend would refuse', () => {
    // `role` is a join the controller does not allow-list.
    expect(parseUserSearch({ sort: 'role,asc' })).toMatchObject({
      sort: USER_DEFAULT_SORT,
    })
    expect(parseUserSearch({ sort: 'username,sideways' })).toMatchObject({
      sort: USER_DEFAULT_SORT,
    })
  })
})
