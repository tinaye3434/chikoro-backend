package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record StudentEnrollmentRequest(
        @NotNull Long studentId,
        @NotNull Long classAcademicYearId,
        LocalDate enrollmentDate,
        EnrollmentStatus status) {}
