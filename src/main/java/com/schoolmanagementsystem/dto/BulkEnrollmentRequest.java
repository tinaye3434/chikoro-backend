package com.schoolmanagementsystem.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import java.util.List;

/** One entry into a programme with a starting class for each selected student. */
public record BulkEnrollmentRequest(
        boolean dryRun,
        Long schoolId,
        @NotNull Long academicYearId,
        @NotNull Long programmeId,
        @NotNull @Min(1) Integer studyYear,
        LocalDate enrollmentDate,
        @NotEmpty List<@Valid StudentRow> students) {

    public record StudentRow(
            @NotNull Long studentId,
            @NotNull Long schoolClassId) {}
}
