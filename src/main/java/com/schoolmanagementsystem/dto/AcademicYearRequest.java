package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * The school year is national reference data (decision D13): there is no {@code schoolId}, and the
 * name is unique across the country.
 */
public record AcademicYearRequest(
        @NotBlank String name,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate) {}
