package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * `userId` is the account the student signs in with; omitting it on create provisions one (D22) and
 * omitting it on update keeps the account the student already has.
 */
public record StudentRequest(
        @NotBlank String firstName,
        @NotBlank String surname,
        @Email @NotBlank String email,
        String address,
        String phoneNumber,
        Long schoolId,
        Long userId) {}
