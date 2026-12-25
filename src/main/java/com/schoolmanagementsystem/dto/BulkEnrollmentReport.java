package com.schoolmanagementsystem.dto;

import java.util.List;

/** Per-student outcome of a combined enrollment and placement run. */
public record BulkEnrollmentReport(
        boolean dryRun, int total, int valid, int created, int skipped, int failed, List<RowResult> rows) {
    public enum Status { VALID, CREATED, SKIPPED, FAILED }

    public record RowResult(Long studentId, String studentLabel, Status status, Long enrollmentId, String message) {}
}
