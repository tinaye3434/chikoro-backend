package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserRequest(
        @NotBlank String username,
        @Size(min = 8) String password,
        @NotNull Long roleId,
        Long zoneId,
        Long schoolId) {

    /** An unscoped account (a national administrator, or a test fixture); the service checks it fits. */
    public UserRequest(String username, String password, Long roleId) {
        this(username, password, roleId, null, null);
    }
}
