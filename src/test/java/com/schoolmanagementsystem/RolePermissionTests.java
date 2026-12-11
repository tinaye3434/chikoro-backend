package com.schoolmanagementsystem;

import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.WriteArea;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * {@link WriteArea} is the single source of truth for the write matrix of decisions D16/D17: the
 * {@code area:write} strings in {@code GET /api/auth/me} and the super-administrator rule in
 * {@code SecurityConfig} are both read off it. These tests fail when a new column arrives without a
 * writer, or when the super administrator stops covering one, so widening or narrowing the matrix
 * stays a deliberate edit.
 */
class RolePermissionTests {

    @Test
    void everyColumnOfTheMatrixIsWritableByTheSuperAdministrator() {
        for (WriteArea area : WriteArea.values()) {
            assertTrue(RoleEnum.SUPER_ADMIN.mayWrite(area),
                    area + " must stay writable by the super administrator");
        }
    }

    @Test
    void everyColumnHasAWriterBeyondTheSuperAdministrator() {
        List<RoleEnum> others = Arrays.stream(RoleEnum.values())
                .filter(role -> role != RoleEnum.SUPER_ADMIN)
                .toList();
        for (WriteArea area : WriteArea.values()) {
            if (area == WriteArea.ROLES) {
                continue; // the security perimeter itself: one writer by design (D16)
            }
            assertTrue(others.stream().anyMatch(role -> role.mayWrite(area)),
                    area + " has no writer besides the super administrator");
        }
    }

    @Test
    void theSuperAdministratorIsTheOnlyRoleThatWritesEveryColumn() {
        for (RoleEnum role : RoleEnum.values()) {
            boolean everyColumn = Arrays.stream(WriteArea.values()).allMatch(role::mayWrite);
            assertEquals(role == RoleEnum.SUPER_ADMIN, everyColumn, role.name());
        }
    }

    @Test
    void permissionsAreExactlyTheColumnsTheRoleMayWrite() {
        for (RoleEnum role : RoleEnum.values()) {
            List<String> expected = Arrays.stream(WriteArea.values())
                    .filter(role::mayWrite)
                    .map(WriteArea::permission)
                    .toList();
            assertEquals(expected, role.permissions(), role.name());
        }
        assertTrue(RoleEnum.STUDENT.permissions().isEmpty(), "a student writes nothing");
    }

    @Test
    void onlyTheSuperAdministratorDefinesARole() {
        long writers = Arrays.stream(RoleEnum.values()).filter(role -> role.mayWrite(WriteArea.ROLES)).count();
        assertEquals(1, writers, "the role rows are the security perimeter itself (D16)");
        assertTrue(RoleEnum.SUPER_ADMIN.mayWrite(WriteArea.ROLES));
    }

    @Test
    void everyAreaCarriesADistinctPermissionString() {
        List<String> permissions = Arrays.stream(WriteArea.values()).map(WriteArea::permission).toList();
        assertEquals(WriteArea.values().length, permissions.stream().distinct().count(),
                "two columns share an area:write string: " + permissions);
        permissions.forEach(permission ->
                assertTrue(permission.endsWith(":write"), permission + " is not an area:write string"));
        WriteArea.ROLES.permission();
        assertFalse(permissions.isEmpty());
    }
}
