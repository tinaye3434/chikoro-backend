import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '@/api/client'
import {
  interruptEnrollment,
  reconcileEnrollment,
  resolveProgressionReview,
  setEnrollmentRepresentative,
  transferEnrollment,
  type StudentEnrollment,
} from '@/api/student-enrollments'
import type { Reference } from '@/api/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type Action = 'transfer' | 'reconcile' | 'defer' | 'withdraw' | 'review'

export function EnrollmentActions({
  enrollment,
  classes,
  onReEnroll,
  onCompleted,
}: {
  enrollment: StudentEnrollment
  classes: Reference[]
  onReEnroll: () => void
  onCompleted: () => void
}) {
  const [action, setAction] = useState<Action | null>(null)
  const [schoolClassId, setSchoolClassId] = useState<number>()
  const [effectiveDate, setEffectiveDate] = useState('')
  const [reason, setReason] = useState('')
  const [reviewAction, setReviewAction] = useState<'UPHOLD' | 'REVERSE'>(
    'UPHOLD'
  )
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: async () => {
      if (action === 'transfer' || action === 'reconcile') {
        if (!schoolClassId) throw new Error('Select a class')
        const input = { schoolClassId, effectiveDate }
        return action === 'transfer'
          ? transferEnrollment(enrollment.id, input)
          : reconcileEnrollment(enrollment.id, input)
      }
      if (action === 'defer' || action === 'withdraw') {
        return interruptEnrollment(enrollment.id, {
          status: action === 'defer' ? 'DEFERRED' : 'WITHDRAWN',
          effectiveDate,
        })
      }
      const decisionId = enrollment.fields.progression?.decisionId
      if (!decisionId)
        throw new Error('No progression decision is awaiting review')
      return resolveProgressionReview(decisionId, {
        action: reviewAction,
        reason,
      })
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['student-enrollments'] })
      await client.invalidateQueries({
        queryKey: ['student-enrollment-history'],
      })
      setAction(null)
      onCompleted()
    },
  })
  const representativeMutation = useMutation({
    mutationFn: (assigned: boolean) =>
      setEnrollmentRepresentative(enrollment.id, assigned),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['student-enrollments'] })
      await client.invalidateQueries({
        queryKey: ['student-enrollment-history'],
      })
      onCompleted()
    },
  })
  const needsClass = action === 'transfer' || action === 'reconcile'
  const needsDate = needsClass || action === 'defer' || action === 'withdraw'

  return (
    <div className='flex flex-wrap gap-2'>
      {enrollment.fields.status === 'ENROLLED' && (
        <>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setAction('transfer')}
          >
            Transfer class
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setAction('defer')}
          >
            Defer
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setAction('withdraw')}
          >
            Drop out
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={representativeMutation.isPending}
            onClick={() =>
              representativeMutation.mutate(
                !enrollment.fields.classRepresentative
              )
            }
          >
            {enrollment.fields.classRepresentative
              ? 'Remove class representative'
              : 'Assign class representative'}
          </Button>
        </>
      )}
      {['DEFERRED', 'WITHDRAWN'].includes(enrollment.fields.status) && (
        <Button size='sm' variant='outline' onClick={onReEnroll}>
          Re-enroll
        </Button>
      )}
      {enrollment.fields.progression?.status === 'REVIEW_REQUIRED' && (
        <Button size='sm' variant='outline' onClick={() => setAction('review')}>
          Resolve progression review
        </Button>
      )}
      {enrollment.fields.reconciliationRequired && (
        <Button
          size='sm'
          variant='outline'
          onClick={() => setAction('reconcile')}
        >
          Reconcile class history
        </Button>
      )}
      <Dialog
        open={action !== null}
        onOpenChange={(open) => !open && setAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionTitle(action)}</DialogTitle>
            <DialogDescription>
              {action === 'review'
                ? enrollment.fields.progression?.reviewReason
                : 'Record the effective date and details for this enrollment action.'}
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-3'>
            {needsDate && (
              <Input
                type='date'
                value={effectiveDate}
                onChange={(event) => setEffectiveDate(event.target.value)}
              />
            )}
            {needsClass && (
              <Select
                value={schoolClassId ? String(schoolClassId) : ''}
                onValueChange={(value) => setSchoolClassId(Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder='Choose class' />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((item) => (
                    <SelectItem key={item.id} value={String(item.id)}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {action === 'review' && (
              <>
                <Select
                  value={reviewAction}
                  onValueChange={(value) =>
                    setReviewAction(value as 'UPHOLD' | 'REVERSE')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='UPHOLD'>Uphold progression</SelectItem>
                    <SelectItem value='REVERSE'>Reverse progression</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder='Reason for resolution'
                />
              </>
            )}
            {mutation.isError && (
              <p className='text-sm text-destructive'>
                {normalizeApiError(mutation.error).message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setAction(null)}>
              Cancel
            </Button>
            <Button
              disabled={
                mutation.isPending ||
                (needsDate && !effectiveDate) ||
                (action === 'review' && !reason.trim())
              }
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function actionTitle(action: Action | null) {
  if (action === 'transfer') return 'Transfer class'
  if (action === 'reconcile') return 'Reconcile class history'
  if (action === 'defer') return 'Defer enrollment'
  if (action === 'withdraw') return 'Record dropout'
  return 'Resolve progression review'
}
