import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { normalizeApiError } from '@/api/client'
import { queryKeys } from '@/api/query-keys'
import { listSchools } from '@/api/schools'
import { assignSchoolToZone, type Zone } from '@/api/zones'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ListEmpty, ListError, ListSkeleton } from '@/components/crud'
import { useCan } from '@/features/auth/queries'
import { SCHOOL_STATUS_LABELS } from '@/features/schools/schema'
import { assignableSchools, schoolOptionLabel } from './school-assignment'

type Props = {
  open: boolean
  zone: Zone | null
  onOpenChange: (open: boolean) => void
}

/** One page of members and one page of candidates: a zone rarely holds more than a hundred. */
const SCHOOL_PAGE_SIZE = 100

/**
 * "Schools in this zone" (decision D21): lists the schools whose `zone` is this zone
 * (`GET /api/schools?zoneId=…`) and, for a session holding `zone-schools:write` — the
 * national office, the zonal office and the super administrator — offers a picker
 * that calls `PUT /api/zones/{zoneId}/schools/{schoolId}`.
 *
 * The write has no body and is idempotent, so the dialog keeps only the chosen id:
 * `['schools']` is invalidated after each assignment, which refreshes both the
 * members here and the `/academics/schools` table.
 */
export function ZoneSchoolsDialog({ open, zone, onOpenChange }: Props) {
  const [selected, setSelected] = useState('')
  const canAssign = useCan('zone-schools:write')
  const queryClient = useQueryClient()
  const zoneId = zone?.id

  const membersQuery = useQuery({
    queryKey: queryKeys.schools({
      scope: 'zone-members',
      zoneId,
      size: SCHOOL_PAGE_SIZE,
    }),
    queryFn: () =>
      listSchools({
        page: 0,
        size: SCHOOL_PAGE_SIZE,
        sort: 'name,asc',
        zoneId: zoneId!,
      }),
    enabled: open && zoneId !== undefined,
  })

  // Only a caller who may assign is offered the candidates; everyone else costs no request.
  const candidatesQuery = useQuery({
    queryKey: queryKeys.schools({
      scope: 'zone-candidates',
      size: SCHOOL_PAGE_SIZE,
    }),
    queryFn: () =>
      listSchools({ page: 0, size: SCHOOL_PAGE_SIZE, sort: 'name,asc' }),
    enabled: open && canAssign && zoneId !== undefined,
  })

  const assignMutation = useMutation({
    mutationFn: (variables: { schoolId: number }) =>
      assignSchoolToZone(zoneId!, variables.schoolId),
    onSuccess: async (school) => {
      await queryClient.invalidateQueries({ queryKey: ['schools'] })
      setSelected('')
      toast.success(
        `${school.fields.name} is now in ${school.fields.zone?.label ?? 'this zone'}`
      )
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  })

  // A closed dialog forgets the pick, so reopening it never shows a stale selection.
  function handleOpenChange(next: boolean) {
    if (!next) setSelected('')
    onOpenChange(next)
  }

  const candidates = useMemo(
    () =>
      zoneId === undefined
        ? []
        : assignableSchools(candidatesQuery.data?.content ?? [], zoneId),
    [candidatesQuery.data, zoneId]
  )

  const members = membersQuery.data
  const memberSchools = members?.content ?? []

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='max-h-[90vh] overflow-y-auto sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Schools in this zone</DialogTitle>
          <DialogDescription>
            {zone
              ? `The schools the ${zone.fields.name} office supervises.`
              : 'Pick a zone to see the schools it supervises.'}
          </DialogDescription>
        </DialogHeader>

        {membersQuery.isError ? (
          <ListError
            title='The schools of this zone could not be loaded.'
            message={normalizeApiError(membersQuery.error).message}
            onRetry={() => void membersQuery.refetch()}
          />
        ) : !members ? (
          <ListSkeleton rows={4} />
        ) : memberSchools.length ? (
          <div className='divide-y rounded-md border'>
            {memberSchools.map((school) => (
              <div key={school.id} className='flex items-center gap-3 p-3'>
                <div className='me-auto'>
                  <p className='text-sm font-medium'>{school.fields.name}</p>
                  <p className='text-xs text-muted-foreground'>
                    {school.fields.email || 'No email on file'}
                  </p>
                </div>
                <Badge
                  variant={
                    school.fields.status === 'ACTIVE' ? 'default' : 'secondary'
                  }
                >
                  {SCHOOL_STATUS_LABELS[school.fields.status]}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <ListEmpty message='No school belongs to this zone yet.' />
        )}

        {members && members.totalElements > memberSchools.length ? (
          <p className='text-xs text-muted-foreground'>
            Showing the first {memberSchools.length} of {members.totalElements}{' '}
            schools. The schools page lists the rest.
          </p>
        ) : null}

        {canAssign ? (
          <div className='space-y-3 rounded-md border p-3'>
            <p className='text-sm font-medium'>Assign a school to this zone</p>
            {candidatesQuery.isError ? (
              <ListError
                title='The schools to choose from could not be loaded.'
                message={normalizeApiError(candidatesQuery.error).message}
                onRetry={() => void candidatesQuery.refetch()}
              />
            ) : !candidatesQuery.data ? (
              <ListSkeleton rows={2} />
            ) : candidates.length ? (
              <>
                <Select value={selected} onValueChange={setSelected}>
                  <SelectTrigger>
                    <SelectValue placeholder='Pick a school' />
                  </SelectTrigger>
                  <SelectContent>
                    {candidates.map((school) => (
                      <SelectItem key={school.id} value={String(school.id)}>
                        {schoolOptionLabel(school)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  disabled={!selected || assignMutation.isPending}
                  onClick={() => {
                    const school = candidates.find(
                      (candidate) => candidate.id === Number(selected)
                    )
                    if (school) assignMutation.mutate({ schoolId: school.id })
                  }}
                >
                  {assignMutation.isPending
                    ? 'Assigning…'
                    : 'Assign to this zone'}
                </Button>
              </>
            ) : (
              <ListEmpty message='Every active school already belongs to this zone.' />
            )}
          </div>
        ) : (
          <p className='text-xs text-muted-foreground'>
            You can see which schools belong to this zone; moving a school in is
            the national or zonal office&apos;s job.
          </p>
        )}

        <DialogFooter>
          <Button variant='outline' onClick={() => handleOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
