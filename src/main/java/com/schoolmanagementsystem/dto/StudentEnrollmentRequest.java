package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** Entry details for a continuous programme enrollment and its initial class. */
public record StudentEnrollmentRequest(
        @NotNull Long studentId,
        @NotNull Long programmeId,
        @NotNull Long academicYearId,
        @NotNull @Min(1) Integer studyYear,
        LocalDate enrollmentDate,
        EnrollmentStatus status,
        @NotNull Long schoolClassId) {}
