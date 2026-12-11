import { apiClient } from './client'

/**
 * Mirrors `ImportService.MAX_ROWS`: the server answers `400` above it, so the page
 * refuses the file before it uploads 500 rows that will be thrown away.
 */
export const MAX_IMPORT_ROWS = 500

/**
 * `ImportCatalog.ColumnType`: how a cell is read before bean validation sees
 * it. Only the server writes these names, so the union is the whole mirror —
 * there is no client-side list to keep in step.
 */
type ImportColumnType =
  'TEXT' | 'EMAIL' | 'INTEGER' | 'CHARACTER' | 'ENUM' | 'PASSWORD'

/** One column a resource accepts; the same list builds the downloadable template. */
export type ImportColumn = {
  name: string
  required: boolean
  type: ImportColumnType
  example: string
  /** The legal values of an `ENUM` column, empty otherwise. */
  allowed: string[]
  /** Set when a blank cell is legal because the server fills the value in. */
  defaultValue: string | null
}

export type ImportResource = {
  resource: string
  label: string
  columns: ImportColumn[]
}

/** `GET /api/imports` — the resources, in the order their files must be imported. */
export type ImportCatalog = {
  resources: ImportResource[]
}

/** One parsed file row. `rowNumber` is the line in the file, the header included. */
export type ImportRow = {
  rowNumber: number
  values: Record<string, string>
}

/**
 * `ImportReport.Status`: `VALID` only appears in a dry run, `CREATED` only in a
 * commit, and `FAILED` in both.
 */
export type ImportRowStatus = 'VALID' | 'CREATED' | 'FAILED'

export type ImportRowResult = {
  rowNumber: number
  status: ImportRowStatus
  /**
   * The row's id: the created record's on a commit, the id it was allocated
   * (then rolled back) on a dry run, `null` on a rejected row.
   */
  id: number | null
  message: string | null
  /** `field` → message, for a row bean validation refused. */
  fieldErrors: Record<string, string>
}

export type ImportReport = {
  resource: string
  dryRun: boolean
  total: number
  valid: number
  created: number
  failed: number
  rows: ImportRowResult[]
}

export async function fetchImportCatalog() {
  const response = await apiClient.get<ImportCatalog>('/imports')
  return response.data
}

/**
 * `dryRun` runs every row through the same checks and rolls them back, so the
 * verdicts are identical to a commit — nothing is written.
 */
export async function runImport(
  resource: string,
  rows: ImportRow[],
  dryRun: boolean
) {
  const response = await apiClient.post<ImportReport>(`/imports/${resource}`, {
    dryRun,
    rows,
  })
  return response.data
}
