import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export type DetailRow = { label: string; value: ReactNode }

type RecordDetailsDialogProps = {
  open: boolean
  title: string
  description?: string
  rows: DetailRow[]
  onOpenChange: (open: boolean) => void
  /**
   * Extra content below the definition list, for a record that owns a nested
   * collection (an invoice's line items). Omitted by every scalar resource.
   */
  children?: ReactNode
}

/** Read-only "view" dialog: a two-column definition list of label/value rows. */
export function RecordDetailsDialog({
  open,
  title,
  description,
  rows,
  onOpenChange,
  children,
}: RecordDetailsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <dl className='grid gap-3 sm:grid-cols-2'>
          {rows.map((row) => (
            <div key={row.label}>
              <dt className='text-xs font-medium text-muted-foreground uppercase'>
                {row.label}
              </dt>
              <dd className='mt-1 text-sm'>{row.value}</dd>
            </div>
          ))}
        </dl>
        {children}
      </DialogContent>
    </Dialog>
  )
}
