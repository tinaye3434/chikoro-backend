package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Administrator-driven password reset ({@code POST /api/users/{id}/password}). */
public record PasswordResetRequest(@NotBlank @Size(min = 8) String password) {}
