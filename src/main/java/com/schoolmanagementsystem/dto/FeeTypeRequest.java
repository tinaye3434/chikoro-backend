package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;

public record FeeTypeRequest(@NotBlank String code, @NotBlank String name) {}
