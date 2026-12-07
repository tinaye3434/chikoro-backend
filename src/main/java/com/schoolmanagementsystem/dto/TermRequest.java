package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record TermRequest(
        @NotBlank String name,
        @NotNull @Min(1) Integer termNumber,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        @NotNull Long academicYearId) {}
