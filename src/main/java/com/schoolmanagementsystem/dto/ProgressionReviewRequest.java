package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProgressionReviewRequest(
        @NotBlank String action,
        @NotBlank @Size(max = 1000) String reason) {}
