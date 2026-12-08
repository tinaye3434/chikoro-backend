package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.security.CurrentUser;

/** The signed-in user, as returned by {@code GET /api/auth/me} and {@code POST /api/auth/login}. */
public record AuthUserResponse(Long id, String username, String role) {
    public static AuthUserResponse from(CurrentUser user) {
        return new AuthUserResponse(user.id(), user.username(), user.role().name());
    }
}
