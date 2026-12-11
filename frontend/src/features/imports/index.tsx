import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { normalizeApiError } from '@/api/client'
import {
  fetchImportCatalog,
  MAX_IMPORT_ROWS,
  type ImportReport,
  type ImportResource,
  type ImportRowResult,
  type ImportRowStatus,
} from '@/api/imports'
import { queryKeys } from '@/api/query-keys'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
import { ListError, ListSkeleton, PageHeading } from '@/components/crud'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useCan } from '@/features/auth/queries'
import {
  downloadCsv,
  ignoredHeaders,
  readCsvFile,
  reportRows,
  templateRows,
  toImportRows,
  type CsvTable,
} from './csv'
import { useImportMutation } from './use-import-mutation'

const STATUS_VARIANT: Record<
  ImportRowStatus,
  'default' | 'secondary' | 'destructive'
> = {
  VALID: 'secondary',
  CREATED: 'default',
  FAILED: 'destructive',
}

/**
 * Bulk import (`specs/30-frontend-architecture.md`, *Bulk import*).
 *
 * The server never sees the file: the browser parses the CSV, keys every cell by
 * the declared column name and posts text rows to `POST /api/imports/{resource}`.
 * The same request is run twice — once with `dryRun` for the preview and once for
 * real — so what the preview says is what the commit does.
 */
export function ImportsPage() {
  const catalogQuery = useQuery({
    queryKey: queryKeys.importCatalog,
    queryFn: fetchImportCatalog,
  })
  const canWrite = useCan('imports:write')

  const [resourceName, setResourceName] = useState<string | null>(null)
  const [table, setTable] = useState<CsvTable | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)
  const importMutation = useImportMutation(setReport)

  const resources = catalogQuery.data?.resources ?? []
  // The first resource is the default until the operator picks another one.
  const selected: ImportResource | null =
    resources.find((resource) => resource.resource === resourceName) ??
    resources[0] ??
    null

  const rows = table && selected ? toImportRows(table, selected.columns) : []
  const ignored =
    table && selected ? ignoredHeaders(table, selected.columns) : []
  const results = new Map<number, ImportRowResult>(
    report ? report.rows.map((row) => [row.rowNumber, row]) : []
  )

  const tooManyRows = rows.length > MAX_IMPORT_ROWS
  const canRun =
    canWrite && rows.length > 0 && !tooManyRows && !importMutation.isPending

  async function handleFile(file: File | undefined) {
    setTable(null)
    setReport(null)
    setFileName(null)
    setFileError(null)
    if (!file) return
    try {
      setTable(await readCsvFile(file))
      setFileName(file.name)
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : 'The file could not be read.'
      )
    }
  }

  function chooseResource(next: string) {
    setResourceName(next)
    setTable(null)
    setReport(null)
    setFileName(null)
    setFileError(null)
  }

  function submit(dryRun: boolean) {
    if (!selected || !canRun) return
    importMutation.mutate({ resource: selected.resource, rows, dryRun })
  }

  return (
    <>
      <Header>
        <span className='me-auto text-sm font-medium text-muted-foreground'>
          System
        </span>
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
      </Header>
      <Main>
        <PageHeading
          permission='imports:write'
          title='Bulk import'
          description='Load records from a CSV file. Every row is checked first, and only the rows that pass are imported.'
        />

        {catalogQuery.isPending ? <ListSkeleton rows={2} /> : null}

        {catalogQuery.isError ? (
          <ListError
            title='Could not load the import catalog'
            message={normalizeApiError(catalogQuery.error).message}
            onRetry={() => void catalogQuery.refetch()}
          />
        ) : null}

        {selected ? (
          <div className='grid gap-6'>
            <Card>
              <CardHeader>
                <CardTitle>1 · Choose a resource and a file</CardTitle>
                <CardDescription>
                  {`Import in this order: ${resources
                    .map((resource) => resource.label)
                    .join(
                      ' → '
                    )}. A later file looks up the earlier ones by name
                  or code, so a student whose school has not been imported yet is
                  reported as a failed row.`}
                </CardDescription>
              </CardHeader>
              <CardContent className='grid gap-4'>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='grid gap-2'>
                    <label
                      className='text-sm font-medium'
                      htmlFor='import-resource'
                    >
                      Resource
                    </label>
                    <Select
                      value={selected.resource}
                      onValueChange={chooseResource}
                    >
                      <SelectTrigger id='import-resource' className='w-full'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {resources.map((resource) => (
                          <SelectItem
                            key={resource.resource}
                            value={resource.resource}
                          >
                            {resource.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className='grid gap-2'>
                    <label
                      className='text-sm font-medium'
                      htmlFor='import-file'
                    >
                      CSV file
                    </label>
                    <Input
                      id='import-file'
                      key={selected.resource}
                      type='file'
                      accept='.csv,text/csv'
                      disabled={!canWrite}
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        // Cleared so the same file can be picked again after a fix.
                        event.target.value = ''
                        void handleFile(file)
                      }}
                    />
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() =>
                      downloadCsv(
                        `${selected.resource}-template.csv`,
                        templateRows(selected.columns)
                      )
                    }
                  >
                    <Download className='size-4' />
                    Download template
                  </Button>
                  <span className='text-sm text-muted-foreground'>
                    The first line names the columns and the second is an
                    example — delete the example before uploading.
                  </span>
                </div>

                {fileError ? (
                  <p className='text-sm text-destructive'>{fileError}</p>
                ) : null}

                {table ? (
                  <p className='text-sm text-muted-foreground'>
                    {fileName}: {rows.length} data row
                    {rows.length === 1 ? '' : 's'} · line 1 is the header
                    {ignored.length > 0
                      ? ` · ignored columns: ${ignored.join(', ')}`
                      : ''}
                  </p>
                ) : null}

                {tooManyRows ? (
                  <p className='text-sm text-destructive'>
                    This file has {rows.length} rows. One request imports at
                    most {MAX_IMPORT_ROWS} — split the file.
                  </p>
                ) : null}

                {!canWrite ? (
                  <p className='text-sm text-muted-foreground'>
                    Only administrators can import files.
                  </p>
                ) : null}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>2 · Check the rows, then import</CardTitle>
                <CardDescription>
                  "Check file" runs every row and rolls the whole request back —
                  nothing is written. Import runs the same rows for real: the
                  rows that fail are reported and skipped, the rest are kept, so
                  a corrected file can be imported again.
                </CardDescription>
              </CardHeader>
              <CardContent className='grid gap-4'>
                <ul className='grid gap-1 text-xs text-muted-foreground sm:grid-cols-2'>
                  {selected.columns.map((column) => (
                    <li key={column.name}>
                      <span className='font-medium text-foreground'>
                        {column.name}
                      </span>
                      {` — ${column.required ? 'required' : 'optional'}, ${column.type.toLowerCase()}`}
                      {column.allowed.length > 0
                        ? ` (${column.allowed.join(', ')})`
                        : ''}
                      {column.defaultValue !== null
                        ? `, defaults to ${column.defaultValue}`
                        : ''}
                      {` · e.g. ${column.example}`}
                    </li>
                  ))}
                </ul>

                <div className='flex flex-wrap items-center gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    disabled={!canRun}
                    onClick={() => submit(true)}
                  >
                    {importMutation.isPending &&
                    importMutation.variables?.dryRun
                      ? 'Checking…'
                      : 'Check file'}
                  </Button>
                  <Button
                    type='button'
                    disabled={!canRun || !report?.dryRun}
                    onClick={() => submit(false)}
                  >
                    {report?.dryRun
                      ? `Import ${report.valid} valid row${report.valid === 1 ? '' : 's'}`
                      : 'Import'}
                  </Button>
                  {importMutation.isPending &&
                  !importMutation.variables?.dryRun ? (
                    <span className='text-sm text-muted-foreground'>
                      Importing…
                    </span>
                  ) : null}
                  {report ? (
                    <Button
                      type='button'
                      variant='ghost'
                      onClick={() =>
                        downloadCsv(
                          `${report.resource}-import-report.csv`,
                          reportRows(report)
                        )
                      }
                    >
                      <Download className='size-4' />
                      Download report
                    </Button>
                  ) : null}
                </div>

                {report ? (
                  <p className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
                    <Badge variant={report.dryRun ? 'outline' : 'secondary'}>
                      {report.dryRun ? 'Dry run' : 'Committed'}
                    </Badge>
                    {`${report.total} row${report.total === 1 ? '' : 's'} · `}
                    {report.dryRun
                      ? `${report.valid} valid · ${report.failed} failed`
                      : `${report.created} created · ${report.failed} failed`}
                  </p>
                ) : null}

                {rows.length > 0 ? (
                  <div className='max-h-[28rem] overflow-auto rounded-md border'>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className='w-16'>Line</TableHead>
                          <TableHead>Values</TableHead>
                          <TableHead className='w-28'>Status</TableHead>
                          <TableHead className='w-1/3'>Problem</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((row) => {
                          const result = results.get(row.rowNumber)
                          const cells = selected.columns.filter(
                            (column) => row.values[column.name]
                          )
                          return (
                            <TableRow key={row.rowNumber}>
                              <TableCell className='text-muted-foreground'>
                                {row.rowNumber}
                              </TableCell>
                              <TableCell>
                                {cells.length > 0 ? (
                                  <div className='flex flex-wrap gap-x-3 gap-y-1 text-xs'>
                                    {cells.map((column) => (
                                      <span key={column.name}>
                                        <span className='text-muted-foreground'>
                                          {column.name}
                                        </span>{' '}
                                        {column.type === 'PASSWORD'
                                          ? '••••••'
                                          : row.values[column.name]}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className='text-xs text-destructive'>
                                    No declared column
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                {result ? (
                                  <Badge
                                    variant={STATUS_VARIANT[result.status]}
                                  >
                                    {result.status}
                                  </Badge>
                                ) : (
                                  <Badge variant='outline'>Not checked</Badge>
                                )}
                              </TableCell>
                              <TableCell className='text-xs'>
                                {result?.message ? (
                                  <p className='text-muted-foreground'>
                                    {result.message}
                                  </p>
                                ) : null}
                                {result
                                  ? Object.entries(result.fieldErrors).map(
                                      ([field, message]) => (
                                        <p
                                          key={field}
                                          className='text-destructive'
                                        >
                                          {field}: {message}
                                        </p>
                                      )
                                    )
                                  : null}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className='text-sm text-muted-foreground'>
                    Choose a CSV file to see its rows here.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        ) : null}
      </Main>
    </>
  )
}
