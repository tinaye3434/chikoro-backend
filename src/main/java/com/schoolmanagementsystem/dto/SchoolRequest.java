package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.StatusEnum;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * `status` is optional: a new school is created `ACTIVE` and an edited one keeps the status it
 * already had, so the create form never has to ask.
 */
public record SchoolRequest(
        @NotBlank String name,
        @Email String email,
        String phoneNumber,
        String address,
        StatusEnum status,
        Long zoneId) {

    /** A school without a zone; the service fills in the caller's zone for a zonal administrator. */
    public SchoolRequest(String name, String email, String phoneNumber, String address,
            StatusEnum status) {
        this(name, email, phoneNumber, address, status, null);
    }
}
