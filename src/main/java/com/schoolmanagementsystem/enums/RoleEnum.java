package com.schoolmanagementsystem.enums;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * The canonical roles. The {@code roles} table stores these names as reference data, but this enum is
 * the source of truth: {@code RoleService} rejects anything else and authorities are derived from it,
 * so a typo in a role name can never silently downgrade (or upgrade) someone's access.
 */
public enum RoleEnum {
    ADMIN,
    LECTURER,
    STUDENT,
    GUARDIAN;

    /** Spring Security authority for this role, e.g. {@code ROLE_ADMIN}. */
    public String authority() {
        return "ROLE_" + name();
    }

    /** Case- and whitespace-insensitive lookup; empty when the name is not a canonical role. */
    public static Optional<RoleEnum> find(String name) {
        if (name == null) {
            return Optional.empty();
        }
        String normalized = name.trim().toUpperCase(Locale.ROOT);
        return Arrays.stream(values())
                .filter(role -> role.name().equals(normalized))
                .findFirst();
    }

    /** Comma-separated names, for validation messages. */
    public static String allowed() {
        return Arrays.stream(values()).map(RoleEnum::name).collect(Collectors.joining(", "));
    }
}
