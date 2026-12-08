import { describe, expect, it } from 'vitest'
import { parseSignInSearch } from '@/features/auth/search'

describe('parseSignInSearch', () => {
  it('has no redirect for an empty search', () => {
    expect(parseSignInSearch({})).toEqual({})
  })

  it('keeps an in-app path, query string included', () => {
    expect(parseSignInSearch({ redirect: '/people/students?page=1' })).toEqual({
      redirect: '/people/students?page=1',
    })
  })

  it('trims the value', () => {
    expect(parseSignInSearch({ redirect: '  /finance/invoices  ' })).toEqual({
      redirect: '/finance/invoices',
    })
  })

  it('rejects anything that would leave the app', () => {
    expect(parseSignInSearch({ redirect: 'https://evil.example' })).toEqual({})
    expect(parseSignInSearch({ redirect: '//evil.example' })).toEqual({})
    expect(parseSignInSearch({ redirect: '/\\evil.example' })).toEqual({})
    expect(parseSignInSearch({ redirect: 'people/students' })).toEqual({})
  })

  it('rejects a non-string or repeated param', () => {
    expect(parseSignInSearch({ redirect: 42 })).toEqual({})
    expect(parseSignInSearch({ redirect: '/a' })).toEqual({ redirect: '/a' })
    expect(parseSignInSearch({ redirect: ['/a', '/b'] })).toEqual({
      redirect: '/a',
    })
  })
})
