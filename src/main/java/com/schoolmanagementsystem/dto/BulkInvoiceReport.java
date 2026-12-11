package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import java.util.List;

/**
 * What became of every student of a billing run, shaped after {@link ImportReport} (see {@code
 * specs/10-api-contract.md} §9). One student failing never hides the others, and a re-run after fixing
 * the cause bills exactly the missing ones.
 *
 * <p>{@code SKIPPED} means "nothing to do: an invoice already exists" and carries its number; {@code
 * FAILED} means "this student was not billed and somebody has to look": no longer active, not enrolled
 * for the term, or - with {@code onExisting = FAIL} - already billed.
 */
public record BulkInvoiceReport(
        boolean dryRun,
        Long termId,
        CurrencyEnum currency,
        int total,
        int valid,
        int created,
        int skipped,
        int failed,
        List<RowResult> rows) {

    public enum Status {
        /** Dry run only: the invoice passed every check and would have been created. */
        VALID,
        /** Committed: {@code invoiceId} and {@code invoiceNumber} are the new invoice. */
        CREATED,
        /** An invoice already exists for this student and term; nothing was written. */
        SKIPPED,
        /** Not billed: {@code message} says what a person has to fix. */
        FAILED,
    }

    public record RowResult(
            Long studentId,
            String studentLabel,
            Status status,
            Long invoiceId,
            String invoiceNumber,
            String message) {}
}
