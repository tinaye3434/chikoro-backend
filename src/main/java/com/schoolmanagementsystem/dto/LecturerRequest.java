package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record LecturerRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        Character gender,
        @Email @NotBlank String email,
        String phoneNumber,
        @NotNull Long userId,
        @NotNull Long schoolId) {}
