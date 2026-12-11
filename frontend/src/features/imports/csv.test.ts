import { describe, expect, it } from 'vitest'
import type { ImportColumn, ImportReport } from '@/api/imports'
import {
  formatCsv,
  ignoredHeaders,
  parseCsv,
  readCsvFile,
  reportRows,
  templateRows,
  toImportRows,
} from '@/features/imports/csv'

function column(overrides: Partial<ImportColumn>): ImportColumn {
  return {
    name: 'name',
    required: true,
    type: 'TEXT',
    example: 'Example',
    allowed: [],
    defaultValue: null,
    ...overrides,
  }
}

const SCHOOL_COLUMNS: ImportColumn[] = [
  column({ name: 'name', example: 'Main Campus' }),
  column({
    name: 'email',
    required: false,
    type: 'EMAIL',
    example: 'info@maincampus.example',
  }),
  column({
    name: 'status',
    required: false,
    type: 'ENUM',
    example: 'ACTIVE',
    allowed: ['ACTIVE', 'INACTIVE'],
    defaultValue: 'ACTIVE',
  }),
]

describe('parseCsv', () => {
  it('splits a header and its data rows', () => {
    expect(parseCsv('name,email\nMain Campus,a@b.c\n')).toEqual({
      headers: ['name', 'email'],
      rows: [['Main Campus', 'a@b.c']],
    })
  })

  it('keeps a quoted comma and a doubled quote inside the cell', () => {
    const table = parseCsv('name,address\n"Main, West","1 ""A"" Street"')
    expect(table.rows).toEqual([['Main, West', '1 "A" Street']])
  })

  it('keeps a stray quote that does not open the cell', () => {
    expect(parseCsv('name\n1 "A" Street').rows).toEqual([['1 "A" Street']])
  })

  it('keeps a newline inside a quoted cell and a blank cell as empty', () => {
    expect(parseCsv('name,address\n"Line\nTwo",\n').rows).toEqual([
      ['Line\nTwo', ''],
    ])
  })

  it('drops the BOM, accepts CRLF and skips blank lines', () => {
    const table = parseCsv('\uFEFFname,email\r\nMain Campus,\r\n\r\n')
    expect(table.headers).toEqual(['name', 'email'])
    expect(table.rows).toEqual([['Main Campus', '']])
  })

  it('trims header names but not cell values', () => {
    const table = parseCsv(' name , email \n Main Campus , a@b.c ')
    expect(table.headers).toEqual(['name', 'email'])
    expect(table.rows).toEqual([[' Main Campus ', ' a@b.c ']])
  })
})

describe('toImportRows', () => {
  it('numbers rows from 2 because the header is line 1', () => {
    const rows = toImportRows(
      parseCsv('name\nMain Campus\nSecond Campus'),
      SCHOOL_COLUMNS
    )
    expect(rows).toEqual([
      { rowNumber: 2, values: { name: 'Main Campus' } },
      { rowNumber: 3, values: { name: 'Second Campus' } },
    ])
  })

  it('matches headers regardless of case or order and drops unknown columns', () => {
    const rows = toImportRows(
      parseCsv('Email,Ignored,NAME\ninfo@maincampus.example,x,Main Campus'),
      SCHOOL_COLUMNS
    )
    expect(rows[0].values).toEqual({
      name: 'Main Campus',
      email: 'info@maincampus.example',
    })
  })

  it('leaves a blank cell out so the server applies the default', () => {
    const rows = toImportRows(
      parseCsv('name,status\nMain Campus,'),
      SCHOOL_COLUMNS
    )
    expect(rows[0].values).toEqual({ name: 'Main Campus' })
  })

  it('trims the value it sends', () => {
    const rows = toImportRows(parseCsv('name\n  Main Campus  '), SCHOOL_COLUMNS)
    expect(rows[0].values.name).toBe('Main Campus')
  })
})

describe('ignoredHeaders', () => {
  it('names the columns the resource does not declare', () => {
    expect(
      ignoredHeaders(parseCsv('name,Favourite colour\nA,blue'), SCHOOL_COLUMNS)
    ).toEqual(['Favourite colour'])
  })

  it('says nothing when every column is declared', () => {
    expect(
      ignoredHeaders(
        parseCsv('Name,email,status\nA,a@b.c,ACTIVE'),
        SCHOOL_COLUMNS
      )
    ).toEqual([])
  })
})

describe('templateRows', () => {
  it('writes the declared columns over the catalog examples', () => {
    expect(templateRows(SCHOOL_COLUMNS)).toEqual([
      ['name', 'email', 'status'],
      ['Main Campus', 'info@maincampus.example', 'ACTIVE'],
    ])
  })
})

describe('formatCsv', () => {
  it('quotes a cell that holds a comma or a quote', () => {
    expect(formatCsv([['a,b', 'say "hi"', 'plain']])).toBe(
      '"a,b","say ""hi""",plain'
    )
  })

  it('round-trips what parseCsv read', () => {
    const table = parseCsv(
      'name,address,note\n"Main, West","1 ""A"" St","a\nb"'
    )
    expect(parseCsv(formatCsv([table.headers, ...table.rows]))).toEqual(table)
  })
})

describe('reportRows', () => {
  const REPORT: ImportReport = {
    resource: 'schools',
    dryRun: true,
    total: 2,
    valid: 1,
    created: 0,
    failed: 1,
    rows: [
      {
        rowNumber: 2,
        status: 'VALID',
        id: null,
        message: null,
        fieldErrors: {},
      },
      {
        rowNumber: 3,
        status: 'FAILED',
        id: null,
        message: 'Please correct the highlighted fields.',
        fieldErrors: { email: 'must be a well-formed email address' },
      },
    ],
  }

  it('writes a header row and one line per verdict', () => {
    expect(reportRows(REPORT)).toEqual([
      ['rowNumber', 'status', 'id', 'message', 'fieldErrors'],
      ['2', 'VALID', '', '', ''],
      [
        '3',
        'FAILED',
        '',
        'Please correct the highlighted fields.',
        'email: must be a well-formed email address',
      ],
    ])
  })

  it('keeps the id of a created row', () => {
    const committed: ImportReport = {
      ...REPORT,
      dryRun: false,
      created: 1,
      rows: [
        {
          rowNumber: 2,
          status: 'CREATED',
          id: 42,
          message: null,
          fieldErrors: {},
        },
      ],
    }
    expect(reportRows(committed)[1]).toEqual(['2', 'CREATED', '42', '', ''])
  })
})

describe('readCsvFile', () => {
  it('reads a File as text', async () => {
    const file = new File(['name,email\nMain Campus,a@b.c\n'], 'schools.csv', {
      type: 'text/csv',
    })
    await expect(readCsvFile(file)).resolves.toEqual({
      headers: ['name', 'email'],
      rows: [['Main Campus', 'a@b.c']],
    })
  })

  it('rejects an empty file', async () => {
    const file = new File(['   \n'], 'empty.csv', { type: 'text/csv' })
    await expect(readCsvFile(file)).rejects.toThrow('The file is empty.')
  })

  it('rejects a file whose first line is blank', async () => {
    const file = new File(['\nname\nMain Campus'], 'headless.csv', {
      type: 'text/csv',
    })
    await expect(readCsvFile(file)).rejects.toThrow(
      'The first line must be the header row.'
    )
  })
})
