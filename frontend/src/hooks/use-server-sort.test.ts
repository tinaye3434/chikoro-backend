import { describe, expect, it, vi } from 'vitest'
import { renderHook } from 'vitest-browser-react'
import { useServerSort } from '@/hooks/use-server-sort'

const SORTABLE_FIELDS = ['firstName', 'studentNumber'] as const
const FALLBACK = 'studentNumber,asc'

describe('useServerSort', () => {
  it('derives SortingState from the sort param', async () => {
    const onSortChange = vi.fn()
    const { result } = await renderHook(() =>
      useServerSort({
        sort: 'firstName,desc',
        sortableFields: SORTABLE_FIELDS,
        fallbackSort: FALLBACK,
        onSortChange,
      })
    )

    expect(result.current.sorting).toEqual([{ id: 'firstName', desc: true }])
  })

  it('falls back when the sort param is missing or invalid', async () => {
    const onSortChange = vi.fn()
    const { result } = await renderHook(() =>
      useServerSort({
        sort: 'password,asc',
        sortableFields: SORTABLE_FIELDS,
        fallbackSort: FALLBACK,
        onSortChange,
      })
    )

    expect(result.current.sorting).toEqual([
      { id: 'studentNumber', desc: false },
    ])
  })

  it('writes the chosen column back as field,direction', async () => {
    const onSortChange = vi.fn()
    const { result, act } = await renderHook(() =>
      useServerSort({
        sort: FALLBACK,
        sortableFields: SORTABLE_FIELDS,
        fallbackSort: FALLBACK,
        onSortChange,
      })
    )

    await act(() => {
      result.current.onSortingChange([{ id: 'firstName', desc: true }])
    })

    expect(onSortChange).toHaveBeenCalledWith('firstName,desc')
  })

  it('applies function updaters against the current sorting state', async () => {
    const onSortChange = vi.fn()
    const { result, act } = await renderHook(() =>
      useServerSort({
        sort: 'studentNumber,desc',
        sortableFields: SORTABLE_FIELDS,
        fallbackSort: FALLBACK,
        onSortChange,
      })
    )

    await act(() => {
      result.current.onSortingChange((previous) =>
        previous.map((entry) => ({ ...entry, desc: !entry.desc }))
      )
    })

    expect(onSortChange).toHaveBeenCalledWith('studentNumber,asc')
  })

  it('ignores changes that would keep the same sort', async () => {
    const onSortChange = vi.fn()
    const { result, act } = await renderHook(() =>
      useServerSort({
        sort: FALLBACK,
        sortableFields: SORTABLE_FIELDS,
        fallbackSort: FALLBACK,
        onSortChange,
      })
    )

    await act(() => {
      result.current.onSortingChange([{ id: 'studentNumber', desc: false }])
    })

    expect(onSortChange).not.toHaveBeenCalled()
  })
})
