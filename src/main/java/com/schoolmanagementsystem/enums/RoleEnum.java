package com.schoolmanagementsystem.enums;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * The canonical roles of the model (decisions D16 and D17). The {@code roles} table stores these names
 * as reference data, but this enum is the source of truth: {@code RoleService} rejects anything else and
 * authorities are derived from it, so a typo in a role name can never silently downgrade (or upgrade)
 * someone's access.
 *
 * <p>Seven roles: one break-glass administrator, three offices and three people of a school. The office
 * decides <em>which</em> data the role may write ({@code SecurityConfig}) and <em>whom</em> it may
 * provision ({@link #canProvision(RoleEnum)}); the permissions below are only what the SPA needs to hide
 * buttons it would be refused anyway.
 */
public enum RoleEnum {
    /**
     * The break-glass administrator (D16): the only role that defines roles and accounts, and the only
     * one that may act in every column of the writer matrix. It belongs to no zone and no school.
     */
    SUPER_ADMIN(Office.SYSTEM),
    /** National office: the reference data of the whole country. */
    NATIONAL_ADMIN(Office.NATIONAL),
    /** Zonal office: the schools of its zone. */
    ZONAL_ADMIN(Office.ZONAL),
    /** School office: the people, the classes and the money of its own school. */
    SCHOOL_ADMIN(Office.SCHOOL),
    /** Teaches the class courses, and owns their marks and their attendance sessions. */
    LECTURER(Office.SCHOOL),
    /**
     * A student who additionally fills the attendance register of the class year it represents (D17).
     * Which year that is does not live in the role: {@code student_enrollments.class_representative}
     * says it, and only the sessions somebody else opened may be filled.
     */
    CLASS_REP(Office.SCHOOL),
    /** Reads its own attendance, results and invoices. */
    STUDENT(Office.SCHOOL);

    /** The four levels of the hierarchy; a role's office is fixed at compile time. */
    public enum Office {
        SYSTEM,
        NATIONAL,
        ZONAL,
        SCHOOL
    }

    private final Office office;

    RoleEnum(Office office) {
        this.office = office;
    }

    /** Spring Security authority for this role, e.g. {@code ROLE_NATIONAL_ADMIN}. */
    public String authority() {
        return "ROLE_" + name();
    }

    public Office office() {
        return office;
    }

    /** The four roles that own an administrator login; the other three are the people of a school. */
    public boolean isOfficeRole() {
        return this == SUPER_ADMIN
                || this == NATIONAL_ADMIN
                || this == ZONAL_ADMIN
                || this == SCHOOL_ADMIN;
    }

    /**
     * A class representative is a student with an extra duty, so it keeps the student's own screens:
     * one account carries one role, and nobody becomes "student plus representative" (D17).
     */
    public boolean isStudentLike() {
        return this == STUDENT || this == CLASS_REP;
    }

    /**
     * Delegated provisioning (decisions D14 and D16): the super administrator hands out everything
     * except another super administrator (a second break-glass account is a bootstrap decision, not a
     * click), the national office everything below it, a zonal office the school-level accounts, and a
     * school office only its own people. The <em>membership</em> half of that promise (this school, this
     * zone) is row-level scoping, T1c.
     */
    public boolean canProvision(RoleEnum target) {
        return switch (this) {
            case SUPER_ADMIN -> target != SUPER_ADMIN;
            case NATIONAL_ADMIN -> target.office == Office.ZONAL || target.office == Office.SCHOOL;
            case ZONAL_ADMIN -> target.office == Office.SCHOOL;
            case SCHOOL_ADMIN -> target == LECTURER || target == CLASS_REP || target == STUDENT;
            case LECTURER, CLASS_REP, STUDENT -> false;
        };
    }

    /** The roles this one may hand out, for the role picker of the user form. */
    public List<RoleEnum> provisionableRoles() {
        return Arrays.stream(values()).filter(this::canProvision).toList();
    }

    /**
     * What this role may write, as {@code area:write} strings handed to the SPA by
     * {@code GET /api/auth/me}. Reads are open to every signed-in role, so they need no entry here.
     *
     * <p>The two narrow areas of D16 are what moved: marks belong to the lecturer who teaches the
     * course ({@code results:write}), the register to whoever teaches it or represents the class
     * ({@code attendance-records:write}), and the people and the money stayed with the school office
     * ({@code school-data:write}).
     */
    public List<String> permissions() {
        return switch (this) {
            case SUPER_ADMIN -> List.of(
                    "zones:write", "roles:write", "users:write", "catalogue:write",
                    "schools:write", "school-data:write", "attendance-sessions:write",
                    "attendance-records:write", "results:write", "imports:write");
            case NATIONAL_ADMIN -> List.of(
                    "zones:write", "users:write", "catalogue:write", "imports:write");
            case ZONAL_ADMIN -> List.of("schools:write", "users:write", "imports:write");
            case SCHOOL_ADMIN -> List.of(
                    "school-data:write", "attendance-sessions:write", "attendance-records:write",
                    "users:write", "imports:write");
            case LECTURER -> List.of(
                    "attendance-sessions:write", "attendance-records:write", "results:write");
            case CLASS_REP -> List.of("attendance-records:write");
            case STUDENT -> List.of();
        };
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