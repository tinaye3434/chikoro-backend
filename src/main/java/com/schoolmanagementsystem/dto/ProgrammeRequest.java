package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ProgrammeRequest(
        @NotBlank String code,
        @NotBlank String name,
        @NotNull @Min(1) Integer durationYears) {}
