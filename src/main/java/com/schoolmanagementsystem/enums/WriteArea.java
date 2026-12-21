package com.schoolmanagementsystem.enums;

/**
 * The write columns of the writer matrix (decisions D16 and D17). Each constant is one column of
 * {@code SecurityConfig} and carries the {@code area:write} string the SPA receives from
 * {@code GET /api/auth/me}.
 *
 * <p>This enum is the single source of truth: {@link RoleEnum#mayWrite(WriteArea)} says who fills a
 * column, {@link RoleEnum#permissions()} is derived from it, and the super administrator writes
 * every column by definition. Adding an area here without giving it a writer (or without the super
 * rule in the filter chain) fails {@code RolePermissionTests}.
 */
public enum WriteArea {
    /** The national catalogue's zones. */
    ZONES("zones:write"),
    /** The role rows themselves: only the break-glass administrator. */
    ROLES("roles:write"),
    /** Account administration, delegated downwards by {@code UserService}. */
    USERS("users:write"),
    /** Academic years, terms, programmes, courses, fee types and fee structures. */
    CATALOGUE("catalogue:write"),
    /** Schools, which belong to a zone. */
    SCHOOLS("schools:write"),
    /** Which schools belong to which zone: the column the national and the zonal office share (D21). */
    ZONE_SCHOOLS("zone-schools:write"),
    /** The people, the classes and the money of one school. */
    SCHOOL_DATA("school-data:write"),
    /** Opening an attendance register. */
    ATTENDANCE_SESSIONS("attendance-sessions:write"),
    /** Filling a register. */
    ATTENDANCE_RECORDS("attendance-records:write"),
    /** Marks: coursework and annual exams. */
    RESULTS("results:write"),
    /** The bulk importer, which writes several resources at once. */
    IMPORTS("imports:write");

    private final String permission;

    WriteArea(String permission) {
        this.permission = permission;
    }

    /** The {@code area:write} string handed to the SPA by {@code GET /api/auth/me}. */
    public String permission() {
        return permission;
    }
}
