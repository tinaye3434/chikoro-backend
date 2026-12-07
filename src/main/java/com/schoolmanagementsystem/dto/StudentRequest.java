package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record StudentRequest(
        @NotBlank String firstName,
        @NotBlank String surname,
        @Email @NotBlank String email,
        String address,
        String phoneNumber,
        @NotNull Long schoolId,
        @NotNull Long userId) {}
