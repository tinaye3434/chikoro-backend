package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.StaffType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * `userId` is the account the staff member signs in with; omitting it on create provisions one (D22)
 * and omitting it on update keeps the account the staff member already has.
 */
public record StaffRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        Character gender,
        @Email @NotBlank String email,
        String phoneNumber,
        @NotNull StaffType type,
        Long userId,
        Long schoolId) {}
