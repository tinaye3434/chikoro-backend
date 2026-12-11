package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.StaffType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record StaffRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        Character gender,
        @Email @NotBlank String email,
        String phoneNumber,
        @NotNull StaffType type,
        @NotNull Long userId,
        @NotNull Long schoolId) {}
