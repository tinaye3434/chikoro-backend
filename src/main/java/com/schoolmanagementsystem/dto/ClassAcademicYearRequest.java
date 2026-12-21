package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotNull;

public record ClassAcademicYearRequest(
        @NotNull Long schoolClassId,
        @NotNull Long academicYearId) {}
