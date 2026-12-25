import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import { CURRENCIES, type Currency } from '@/api/currency'
import { listFeeStructures } from '@/api/fee-structures'
import {
  MAX_BULK_INVOICES,
  type BulkInvoiceReport,
  type BulkInvoiceRowStatus,
} from '@/api/invoices'
import {
  listClassOptionsForSchool,
  listFeeTypeOptions,
  listSchoolOptions,
  listTermOptions,
} from '@/api/lookups'
import { queryKeys } from '@/api/query-keys'
import { CURRENCY_LABELS, formatMoney } from '@/lib/money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfigDrawer } from '@/components/config-drawer'
import { ModuleTabs, PageHeading, ListSkeleton } from '@/components/crud'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCan, useCurrentUser } from '@/features/auth/queries'
import {
  invoiceLineTotal,
  invoiceQuantityField,
  invoiceTotal,
} from '@/features/invoices/schema'
import { INVOICE_TABS } from '@/features/invoices/tabs'
import type { BillingSearch } from './search'
import { useBulkInvoiceMutation } from './use-bulk-invoice-mutation'

type Props = {
  search: BillingSearch
  onSearchChange: (next: Partial<BillingSearch>) => void
}

/** One fee line of the run; `key` only exists so React can keep a row stable. */
type Line = {
  key: number
  feeTypeId: number
  quantity: number
  amount: number | undefined
}

const ON_EXISTING = ['SKIP', 'FAIL'] as const
type OnExisting = (typeof ON_EXISTING)[number]

const ON_EXISTING_LABELS: Record<OnExisting, string> = {
  SKIP: 'Skip it and report it',
  FAIL: 'Report it as failed',
}

const STATUS_VARIANT: Record<
  BulkInvoiceRowStatus,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  VALID: 'secondary',
  CREATED: 'default',
  SKIPPED: 'outline',
  FAILED: 'destructive',
}

/**
 * The billing run (decision D19, `specs/30-frontend-architecture.md`, *Billing
 * run*).
 *
 * It is not a paged list: the roster is resolved by the server from a selector —
 * a page holds 100 rows and a school is bigger than that — so this screen posts a
 * selection and renders the per-student report that comes back. The same request
 * runs twice, once with `dryRun` for the preview and once for real, exactly like
 * `/system/imports`; the commit button therefore stays disabled until a dry run
 * has passed.
 *
 * The selection lives in the URL (it is what the run is *about*), the fee lines
 * and the collision rule are local state (they are the payload).
 *
 * The campus is not part of the choice: a school office bills its own school, so
 * the school picker only exists for an office that has none (D19). The classes
 * offered are the ones of that campus; the server checks each against the term's
 * academic year (D24), because a run bills one year at a time.
 */
export function InvoiceBillingPage({ search, onSearchChange }: Props) {
  const canWrite = useCan('school-data:write')
  const { data: user } = useCurrentUser()
  /** The campus this account belongs to; `null` for an office that has none. */
  const ownSchool = user?.school ?? null
  const campusId = ownSchool?.id ?? search.schoolId
  const [lines, setLines] = useState<Line[]>([
    { key: 0, feeTypeId: 0, quantity: 1, amount: undefined },
  ])
  const [onExisting, setOnExisting] = useState<OnExisting>('SKIP')
  const [report, setReport] = useState<BulkInvoiceReport | null>(null)
  const nextKey = useRef(1)
  const bulkMutation = useBulkInvoiceMutation(setReport)

  const termsQuery = useQuery({
    queryKey: queryKeys.termOptions,
    queryFn: listTermOptions,
  })
  const schoolsQuery = useQuery({
    queryKey: queryKeys.schoolOptions,
    queryFn: listSchoolOptions,
    // A school office has one campus and may not name another, so no picker.
    enabled: !ownSchool,
  })
  const feeTypesQuery = useQuery({
    queryKey: queryKeys.feeTypeOptions,
    queryFn: listFeeTypeOptions,
  })
  const classesQuery = useQuery({
    // Under the `school-classes` prefix, so a class write refreshes it.
    queryKey: queryKeys.schoolClasses({
      schoolId: campusId ?? 0,
      options: true,
    }),
    queryFn: () =>
      // `enabled` below keeps this from firing before a campus is known.
      listClassOptionsForSchool(campusId ?? 0),
    enabled: !!campusId,
  })
  const priceListQuery = useQuery({
    queryKey: queryKeys.feeStructures({ page: 0, size: 100, sort: 'id,asc' }),
    queryFn: () => listFeeStructures({ page: 0, size: 100, sort: 'id,asc' }),
  })

  /** `feeTypeId:currency` → amount: the same pair the server looks the price up by. */
  const prices = useMemo(() => {
    const map = new Map<string, number>()
    for (const structure of priceListQuery.data?.content ?? []) {
      map.set(
        `${structure.fields.feeType.id}:${structure.fields.currency}`,
        structure.fields.amount
      )
    }
    return map
  }, [priceListQuery.data])

  const priceOf = (line: Line) =>
    prices.get(`${line.feeTypeId}:${search.currency}`)

  const total = invoiceTotal(
    lines.map((line) => ({
      amount: line.amount ?? priceOf(line),
      quantity: line.quantity,
    }))
  )

  /** Any change invalidates the preview: the next commit has to be checked again. */
  function choose(patch: Partial<BillingSearch>) {
    setReport(null)
    onSearchChange(patch)
  }

  function editLines(next: Line[]) {
    setReport(null)
    setLines(next)
  }

  function addLine() {
    editLines([
      ...lines,
      { key: nextKey.current++, feeTypeId: 0, quantity: 1, amount: undefined },
    ])
  }

  function removeLine(key: number) {
    editLines(lines.filter((line) => line.key !== key))
  }

  function patchLine(key: number, patch: Partial<Line>) {
    editLines(
      lines.map((line) => (line.key === key ? { ...line, ...patch } : line))
    )
  }

  function toggleClass(schoolClassId: number, checked: boolean) {
    choose({
      classIds: checked
        ? [...search.classIds, schoolClassId]
        : search.classIds.filter((id) => id !== schoolClassId),
    })
  }

  const chosenFeeTypes = lines.filter((line) => line.feeTypeId > 0)
  const problems: string[] = []
  if (!search.termId) problems.push('Choose the term to bill.')
  if (!campusId) problems.push('Choose the school to bill.')
  if (chosenFeeTypes.length === 0) problems.push('Add at least one fee line.')
  if (chosenFeeTypes.length < lines.length)
    problems.push('Every fee line needs a fee type.')
  if (
    chosenFeeTypes.some(
      (line) =>
        line.amount !== undefined && !(invoiceLineTotal(line.amount, 1) >= 0.01)
    )
  ) {
    problems.push('A unit price override must round to at least 0.01.')
  }
  if (
    chosenFeeTypes.some(
      (line) => !invoiceQuantityField.safeParse(line.quantity).success
    )
  ) {
    problems.push('Every quantity must be a positive whole number.')
  }
  const canRun = canWrite && problems.length === 0 && !bulkMutation.isPending

  function submit(dryRun: boolean) {
    if (!canRun || !search.termId || !campusId) return
    bulkMutation.mutate({
      dryRun,
      termId: search.termId,
      currency: search.currency,
      // A blank amount is left out, so the server takes the national price list.
      items: chosenFeeTypes.map((line) => ({
        feeTypeId: line.feeTypeId,
        amount: line.amount,
        quantity: line.quantity,
      })),
      selector: {
        // The server holds a school office to its own campus either way.
        schoolId: campusId,
        schoolClassIds: search.classIds,
      },
      onExisting,
    })
  }

  const classes = classesQuery.data ?? []

  return (
    <>
      <Header>
        <div className='me-auto text-sm font-medium text-muted-foreground'>
          Finance
        </div>
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='school-data:write'
          title='Billing run'
          description='One term invoice per enrolled student. The server resolves the roster, checks every student first and reports each verdict.'
        />
        <ModuleTabs value='/finance/invoices/billing' tabs={INVOICE_TABS} />

        <div className='grid gap-6'>
          <Card>
            <CardHeader>
              <CardTitle>1 · What to bill</CardTitle>
              <CardDescription>
                The roster comes from the enrollments of the term&rsquo;s
                academic year, so nobody has to be ticked student by student.
              </CardDescription>
            </CardHeader>
            <CardContent className='grid gap-4'>
              <div className='grid gap-4 sm:grid-cols-3'>
                <div className='grid gap-2'>
                  <Label htmlFor='billing-term'>Term</Label>
                  <Select
                    value={search.termId ? String(search.termId) : ''}
                    onValueChange={(value) =>
                      // A class only runs for some years, so the chosen ones are
                      // dropped when the term changes.
                      choose({ termId: Number(value), classIds: [] })
                    }
                  >
                    <SelectTrigger id='billing-term' className='w-full'>
                      <SelectValue placeholder='Select a term' />
                    </SelectTrigger>
                    <SelectContent>
                      {(termsQuery.data ?? []).map((term) => (
                        <SelectItem key={term.id} value={String(term.id)}>
                          {term.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='billing-school'>School</Label>
                  {ownSchool ? (
                    <>
                      <p
                        id='billing-school'
                        className='py-2 text-sm font-medium'
                      >
                        {ownSchool.label}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        Your office bills its own campus.
                      </p>
                    </>
                  ) : (
                    <Select
                      value={search.schoolId ? String(search.schoolId) : ''}
                      onValueChange={(value) =>
                        choose({ schoolId: Number(value), classIds: [] })
                      }
                    >
                      <SelectTrigger id='billing-school' className='w-full'>
                        <SelectValue placeholder='Select a school' />
                      </SelectTrigger>
                      <SelectContent>
                        {(schoolsQuery.data ?? []).map((school) => (
                          <SelectItem key={school.id} value={String(school.id)}>
                            {school.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='billing-currency'>Currency</Label>
                  <Select
                    value={search.currency}
                    onValueChange={(value) =>
                      choose({ currency: value as Currency })
                    }
                  >
                    <SelectTrigger id='billing-currency' className='w-full'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((currency) => (
                        <SelectItem key={currency} value={currency}>
                          {CURRENCY_LABELS[currency]} ({currency})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className='grid gap-2'>
                <Label>Classes</Label>
                <p className='text-sm text-muted-foreground'>
                  Leave every box clear to bill every class of the campus in the
                  term&rsquo;s academic year; ticking one or more bills only
                  their enrolled students. A run bills at most{' '}
                  {MAX_BULK_INVOICES} students, so a bigger school is billed one
                  class at a time.
                </p>
                {!campusId ? (
                  <p className='text-sm text-muted-foreground'>
                    Choose a school to see its classes.
                  </p>
                ) : classesQuery.isPending ? (
                  <ListSkeleton rows={2} />
                ) : classes.length === 0 ? (
                  <p className='text-sm text-muted-foreground'>
                    This school has no classes yet.
                  </p>
                ) : (
                  <div className='grid max-h-56 gap-2 overflow-auto rounded-md border p-3 sm:grid-cols-2'>
                    {classes.map((schoolClass) => (
                      <div
                        key={schoolClass.id}
                        className='flex items-center gap-2 text-sm'
                      >
                        <Checkbox
                          id={`billing-class-${schoolClass.id}`}
                          checked={search.classIds.includes(schoolClass.id)}
                          onCheckedChange={(checked) =>
                            toggleClass(schoolClass.id, checked === true)
                          }
                        />
                        <Label
                          htmlFor={`billing-class-${schoolClass.id}`}
                          className='font-normal'
                        >
                          {schoolClass.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                )}
                {classesQuery.isError ? (
                  <p className='text-sm text-destructive'>
                    {normalizeApiError(classesQuery.error).message}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2 · Fee lines</CardTitle>
              <CardDescription>
                One line per fee type. Quantity applies to each student. Leave a
                unit price blank to charge the national price list for the
                chosen currency — the amount is copied onto every invoice, so a
                later price change never rewrites an issued bill.
              </CardDescription>
            </CardHeader>
            <CardContent className='grid gap-4'>
              <div className='grid gap-3'>
                {lines.map((line, index) => {
                  const price = priceOf(line)
                  return (
                    <div
                      key={line.key}
                      className='grid gap-3 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]'
                    >
                      <Select
                        value={line.feeTypeId ? String(line.feeTypeId) : ''}
                        onValueChange={(value) =>
                          patchLine(line.key, { feeTypeId: Number(value) })
                        }
                      >
                        <SelectTrigger
                          aria-label={`Fee type of line ${index + 1}`}
                        >
                          <SelectValue placeholder='Select a fee type' />
                        </SelectTrigger>
                        <SelectContent>
                          {(feeTypesQuery.data ?? []).map((feeType) => (
                            <SelectItem
                              key={feeType.id}
                              value={String(feeType.id)}
                            >
                              {feeType.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type='number'
                        min={1}
                        max={2147483647}
                        step={1}
                        aria-label={`Quantity of line ${index + 1}`}
                        value={line.quantity || ''}
                        onChange={(event) => {
                          const raw = event.target.value
                          patchLine(line.key, {
                            quantity: raw === '' ? 0 : Number(raw),
                          })
                        }}
                      />
                      <div className='grid gap-1'>
                        <Input
                          type='number'
                          min={0.01}
                          step='0.01'
                          aria-label={`Unit price of line ${index + 1}`}
                          placeholder={
                            price === undefined
                              ? 'No price'
                              : formatMoney(price, search.currency)
                          }
                          value={line.amount ?? ''}
                          onChange={(event) => {
                            const raw = event.target.value
                            patchLine(line.key, {
                              amount: raw === '' ? undefined : Number(raw),
                            })
                          }}
                        />
                        <p className='text-xs text-muted-foreground'>
                          {price === undefined
                            ? 'Enter an amount: this fee type has no price.'
                            : `Price list: ${formatMoney(price, search.currency)}`}
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          Line total:{' '}
                          {formatMoney(
                            invoiceLineTotal(
                              line.amount ?? price,
                              line.quantity
                            ),
                            search.currency
                          )}
                        </p>
                      </div>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        aria-label={`Remove fee line ${index + 1}`}
                        disabled={lines.length === 1}
                        onClick={() => removeLine(line.key)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  )
                })}
              </div>
              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={addLine}
                >
                  <Plus />
                  Add fee line
                </Button>
                <span className='text-sm text-muted-foreground'>
                  Total per invoice: {formatMoney(total, search.currency)}
                </span>
              </div>

              <div className='grid gap-2 sm:max-w-sm'>
                <Label htmlFor='billing-existing'>
                  A student who already has an invoice
                </Label>
                <Select
                  value={onExisting}
                  onValueChange={(value) => {
                    setReport(null)
                    setOnExisting(value as OnExisting)
                  }}
                >
                  <SelectTrigger id='billing-existing' className='w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ON_EXISTING.map((rule) => (
                      <SelectItem key={rule} value={rule}>
                        {ON_EXISTING_LABELS[rule]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className='text-xs text-muted-foreground'>
                  Skipping makes a re-run after a partial failure bill exactly
                  the students still missing an invoice.
                </p>
              </div>

              {problems.length > 0 ? (
                <ul className='grid gap-1 text-sm text-muted-foreground'>
                  {problems.map((problem) => (
                    <li key={problem}>{problem}</li>
                  ))}
                </ul>
              ) : null}

              {!canWrite ? (
                <p className='text-sm text-muted-foreground'>
                  Only the school office can run billing.
                </p>
              ) : null}

              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={!canRun}
                  onClick={() => submit(true)}
                >
                  {bulkMutation.isPending && bulkMutation.variables?.dryRun
                    ? 'Checking…'
                    : 'Check'}
                </Button>
                <Button
                  type='button'
                  disabled={!canRun || !report?.dryRun}
                  onClick={() => submit(false)}
                >
                  {report?.dryRun
                    ? `Bill ${report.valid} student${report.valid === 1 ? '' : 's'}`
                    : 'Bill'}
                </Button>
                {bulkMutation.isPending && !bulkMutation.variables?.dryRun ? (
                  <span className='text-sm text-muted-foreground'>
                    Billing…
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {report ? (
            <Card>
              <CardHeader>
                <CardTitle>3 · Report</CardTitle>
                <CardDescription>
                  {report.dryRun
                    ? 'Nothing was written: this is what a commit would do.'
                    : 'Committed: every invoice listed below exists now.'}
                </CardDescription>
              </CardHeader>
              <CardContent className='grid gap-4'>
                <p className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
                  <Badge variant={report.dryRun ? 'outline' : 'secondary'}>
                    {report.dryRun ? 'Dry run' : 'Committed'}
                  </Badge>
                  {`${report.total} student${report.total === 1 ? '' : 's'} · `}
                  {report.dryRun
                    ? `${report.valid} valid · ${report.failed} failed`
                    : `${report.created} created · ${report.skipped} skipped · ${report.failed} failed`}
                </p>
                <div className='max-h-[28rem] overflow-auto rounded-md border'>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead className='w-28'>Status</TableHead>
                        <TableHead className='w-40'>Invoice</TableHead>
                        <TableHead>Problem</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.rows.map((row) => (
                        <TableRow key={`${row.studentId}-${row.status}`}>
                          <TableCell>{row.studentLabel}</TableCell>
                          <TableCell>
                            <Badge variant={STATUS_VARIANT[row.status]}>
                              {row.status}
                            </Badge>
                          </TableCell>
                          <TableCell className='font-mono text-xs'>
                            {row.invoiceNumber ?? ''}
                          </TableCell>
                          <TableCell className='text-xs text-muted-foreground'>
                            {row.message ?? ''}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </Main>
    </>
  )
}
