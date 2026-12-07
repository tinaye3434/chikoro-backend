package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SchoolClassRequest(
        @NotBlank String name,
        @NotNull Long schoolId,
        @NotNull Long programmeId,
        @NotNull Long startAcademicYearId,
        @NotNull Long endAcademicYearId) {}
