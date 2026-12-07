package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.StatusEnum;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SchoolRequest(
        @NotBlank String name,
        @Email String email,
        String phoneNumber,
        String address,
        @NotNull StatusEnum status) {}
