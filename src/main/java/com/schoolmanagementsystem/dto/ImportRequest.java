package com.schoolmanagementsystem.dto;

import java.util.List;
import java.util.Map;

/**
 * One import request: the rows the caller parsed out of its file, in file order.
 *
 * <p>The server never sees the file itself — the SPA parses the CSV and sends the cells as text — so
 * the same endpoint works for any source (CSV today, a spreadsheet export later) and the validation
 * rules stay the ones the CRUD endpoints already enforce.
 */
public record ImportRequest(boolean dryRun, List<Row> rows) {

    /**
     * @param rowNumber the 1-based line in the file (a CSV header is line 1), so the report can point
     *     at the line the operator has to fix.
     * @param values column name to cell text; columns the resource does not declare are ignored.
     */
    public record Row(int rowNumber, Map<String, String> values) {}
}
