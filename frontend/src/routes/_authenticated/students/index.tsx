import { createFileRoute } from '@tanstack/react-router'
import { StudentsPage, type StudentSearch } from '@/features/students'

/* eslint-disable react-refresh/only-export-components */

function normalizeSearch(search: Record<string, unknown>): StudentSearch {
  const page = Number(search.page)
  const size = Number(search.size)
  const schoolId = Number(search.schoolId)
  const sort =
    typeof search.sort === 'string' &&
    /^(id|createdAt|updatedAt|firstName|surname|email|studentNumber),(asc|desc)$/.test(
      search.sort
    )
      ? search.sort
      : 'studentNumber,asc'
  return {
    page: Number.isInteger(page) && page >= 0 ? page : 0,
    size: [10, 20, 50, 100].includes(size) ? size : 20,
    sort,
    schoolId: Number.isInteger(schoolId) && schoolId > 0 ? schoolId : undefined,
  }
}

export const Route = createFileRoute('/_authenticated/students/')({
  validateSearch: normalizeSearch,
  component: StudentsRoute,
})

function StudentsRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <StudentsPage
      search={search}
      onSearchChange={(next) =>
        navigate({
          search: (previous) => ({ ...previous, ...next }),
          replace: true,
        })
      }
    />
  )
}
