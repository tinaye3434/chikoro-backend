package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

/**
 * One billing run: the fee lines every invoice carries, and the students it covers (decision D19).
 *
 * <p>The students are resolved by the server from a {@link Selector} - the classes of {@code termId}'s
 * academic year in one campus - so "bill the whole of Form 2A" is one request, not a page-by-page walk
 * through {@code /api/student-enrollments}. {@code studentIds} narrows that roster further, so "bill these
 * five of Form 2A" is the same call; an id the selector does not resolve is reported, never silently
 * dropped. A class is a static catalogue row (D24): the term's academic year picks which enrolment of the
 * class is meant.
 *
 * <p>A line without {@code amount} takes the national price list (D13) for its fee type and currency,
 * which is then copied onto the invoice's items - a later price change never rewrites an issued bill.
 *
 * @param dryRun every row goes through the same checks and is rolled back, exactly like
 *     {@link ImportRequest#dryRun()}, so the screen can show the verdicts before anything is written.
 * @param onExisting what a student who already has an invoice for this term counts as: {@link
 *     OnExisting#SKIP} (the default) reports it and moves on, which makes a re-run of a partially failed
 *     batch idempotent; {@link OnExisting#FAIL} refuses it instead.
 */
public record BulkInvoiceRequest(
        boolean dryRun,
        @NotNull Long termId,
        @NotNull CurrencyEnum currency,
        @NotEmpty List<@Valid Item> items,
        @Valid Selector selector,
        List<Long> studentIds,
        OnExisting onExisting) {

    public enum OnExisting {
        SKIP,
        FAIL
    }

    /** @param amount unit price, or {@code null} to use the national price list */
    public record Item(
            @NotNull Long feeTypeId,
            @DecimalMin(value = "0", inclusive = false) BigDecimal amount,
            BigDecimal quantity) {
        public Item(Long feeTypeId, BigDecimal amount) {
            this(feeTypeId, amount, null);
        }
    }

    /**
     * The campus and the classes a run covers. A school office never has to name its campus - the one its
     * session carries is used, and naming another is refused ({@code 403}): the classes are the choice, the
     * school is who is asking (decision D19). Only an office without a school of its own (the system
     * administrator) has to give {@code schoolId}.
     *
     * @param schoolId the campus the caller means; {@code null} means "the caller's own school".
     * @param schoolClassIds empty means "every enrolled student of that campus in the term's academic
     *     year"; each named class is checked against the run's campus and the term's academic year (D24).
     */
    public record Selector(Long schoolId, List<Long> schoolClassIds) {}

    public OnExisting onExistingOrSkip() {
        return onExisting == null ? OnExisting.SKIP : onExisting;
    }
}
