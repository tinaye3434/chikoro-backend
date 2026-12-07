package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ClassAcademicYearRequest(
        @NotNull @Min(1) Integer studyYear,
        @NotNull Long schoolClassId,
        @NotNull Long academicYearId) {}
