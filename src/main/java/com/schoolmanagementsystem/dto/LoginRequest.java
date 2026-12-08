package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Login payload. {@code password} is only {@code @NotBlank} on purpose: the 8-character minimum is a
 * <em>creation</em> rule, and enforcing it here would both leak the policy and lock out any legacy
 * account that predates it.
 */
public record LoginRequest(@NotBlank String username, @NotBlank String password) {}
