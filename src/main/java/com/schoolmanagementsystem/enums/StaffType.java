package com.schoolmanagementsystem.enums;

/**
 * The job a {@code staff} row describes (decision D20).
 *
 * <p>The campus is one table, not one per trade: a lecturer, the school office, an accountant, a
 * librarian and the support staff all carry the same profile and the same single sign-in account. The
 * type is what tells them apart, and it is the only one that carries a permission: a class course may
 * only be assigned to a {@link #LECTURER}, because the marks of that course belong to whoever teaches it
 * (D16).
 *
 * <p>The values are the strings of the {@code staff.type} column, so a new constant is a migration too.
 */
public enum StaffType {
    LECTURER,
    ADMINISTRATOR,
    ACCOUNTANT,
    LIBRARIAN,
    SUPPORT,
}
