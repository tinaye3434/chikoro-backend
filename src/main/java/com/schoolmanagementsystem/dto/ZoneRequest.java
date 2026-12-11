package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.StatusEnum;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * `status` is optional: a new zone is created `ACTIVE` and an edited one keeps the status it
 * already had.
 */
public record ZoneRequest(
        @NotBlank String name,
        @Email String email,
        String phoneNumber,
        String address,
        StatusEnum status) {}
