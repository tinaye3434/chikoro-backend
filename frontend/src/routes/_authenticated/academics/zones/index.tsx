import { createFileRoute } from '@tanstack/react-router'
import { ZonesPage } from '@/features/zones'
import { parseZoneSearch } from '@/features/zones/search'

/* eslint-disable react-refresh/only-export-components */

export const Route = createFileRoute('/_authenticated/academics/zones/')({
  validateSearch: parseZoneSearch,
  component: ZonesRoute,
})

function ZonesRoute() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ZonesPage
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
