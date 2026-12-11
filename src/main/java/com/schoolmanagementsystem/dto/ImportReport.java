package com.schoolmanagementsystem.dto;

import java.util.List;
import java.util.Map;

/**
 * What became of every row of an import. One row failing never hides the others: an operator gets a
 * per-line verdict it can download, fix and re-upload (see {@code specs/10-api-contract.md} §8).
 *
 * <p>Passwords never appear here: a row is identified by its number and the id it created.
 */
public record ImportReport(
        String resource,
        boolean dryRun,
        int total,
        int valid,
        int created,
        int failed,
        List<RowResult> rows) {

    public enum Status {
        /** Dry run only: the row passed every check and would have been created. */
        VALID,
        /** Committed: {@code id} is the new record. */
        CREATED,
        /** Rejected: {@code message} (and {@code fieldErrors}, when bean validation was the reason). */
        FAILED,
    }

    public record RowResult(
            int rowNumber,
            Status status,
            Long id,
            String message,
            Map<String, String> fieldErrors) {}
}
