import type { ImportColumn, ImportReport, ImportRow } from '@/api/imports'

/**
 * The parsed file. `headers` keep the operator's spelling and order; the report
 * counts the header as line 1, so the first data row is line 2 — which is the
 * number `toImportRows` puts on it.
 */
export type CsvTable = {
  headers: string[]
  rows: string[][]
}

/**
 * RFC 4180 in, the same back out: quoted cells may hold commas and newlines, an
 * inner quote is doubled, and a BOM or a CRLF line ending must not reach the
 * server as part of a value.
 */
export function parseCsv(text: string): CsvTable {
  const records = splitRecords(text.replace(/^\uFEFF/, ''))
  const [header = [], ...rows] = records
  return {
    headers: header.map((cell) => cell.trim()),
    // A trailing newline, or a blank line inside the file, is not a row.
    rows: rows.filter((row) => row.some((cell) => cell.trim() !== '')),
  }
}

function splitRecords(text: string): string[][] {
  const records: string[][] = []
  let record: string[] = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted) {
      if (character !== '"') {
        cell += character
      } else if (text[index + 1] === '"') {
        cell += '"'
        index += 1
      } else {
        quoted = false
      }
      continue
    }
    if (character === '"' && cell === '') {
      // Only a quote that opens the cell is a quote: a stray one mid-cell is text.
      quoted = true
    } else if (character === ',') {
      record.push(cell)
      cell = ''
    } else if (character === '\r') {
      continue
    } else if (character === '\n') {
      record.push(cell)
      records.push(record)
      record = []
      cell = ''
    } else {
      cell += character
    }
  }

  // Whatever is left is the last row, unless the file ended with a newline.
  if (cell !== '' || record.length > 0) {
    record.push(cell)
    records.push(record)
  }
  return records
}

export function formatCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\n')
}

function escapeCell(cell: string): string {
  return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell
}

/**
 * The file's cells as the server reads them: keyed by the declared column name, so
 * a differently-cased or re-ordered header still lands in the right field, and a
 * column the resource does not declare is dropped rather than sent.
 *
 * A blank cell is left out on purpose: `values` then carries only what the
 * operator typed, and the server applies the column default or reports the
 * missing value, exactly as it would for a hand-written request.
 */
export function toImportRows(
  table: CsvTable,
  columns: ImportColumn[]
): ImportRow[] {
  const declared = new Map(
    columns.map((column) => [column.name.toLowerCase(), column.name])
  )
  return table.rows.map((cells, index) => {
    const values: Record<string, string> = {}
    table.headers.forEach((header, columnIndex) => {
      const name = declared.get(header.trim().toLowerCase())
      if (!name) return
      const cell = (cells[columnIndex] ?? '').trim()
      if (cell !== '') values[name] = cell
    })
    return { rowNumber: index + 2, values }
  })
}

/** Header row plus the catalog's example row — what "Download template" writes. */
export function templateRows(columns: ImportColumn[]): string[][] {
  return [
    columns.map((column) => column.name),
    columns.map((column) => column.example),
  ]
}

/** The verdicts as a file an operator can open, fix and upload again. */
export function reportRows(report: ImportReport): string[][] {
  return [
    ['rowNumber', 'status', 'id', 'message', 'fieldErrors'],
    ...report.rows.map((row) => [
      String(row.rowNumber),
      row.status,
      row.id === null ? '' : String(row.id),
      row.message ?? '',
      Object.entries(row.fieldErrors)
        .map(([field, message]) => `${field}: ${message}`)
        .join('; '),
    ]),
  ]
}

/** Reported columns the file has no value for, so the operator sees what was ignored. */
export function ignoredHeaders(
  table: CsvTable,
  columns: ImportColumn[]
): string[] {
  const declared = new Set(columns.map((column) => column.name.toLowerCase()))
  return table.headers.filter(
    (header) => header !== '' && !declared.has(header.trim().toLowerCase())
  )
}

/** Cell text of a parsed file; a browser can read a `File` as text without a library. */
export async function readCsvFile(file: File): Promise<CsvTable> {
  const text = await file.text()
  if (text.trim() === '') {
    throw new Error('The file is empty.')
  }
  const table = parseCsv(text)
  if (table.headers.length === 0 || table.headers.every((header) => !header)) {
    throw new Error('The first line must be the header row.')
  }
  return table
}

/** Saves `rows` as a CSV download. Nothing is sent to the server for this. */
export function downloadCsv(fileName: string, rows: string[][]): void {
  const blob = new Blob([formatCsv(rows)], {
    type: 'text/csv;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
