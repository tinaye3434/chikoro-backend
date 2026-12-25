package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;

public record SchoolClassRequest(
        @NotBlank String name,
        Long schoolId) {}
