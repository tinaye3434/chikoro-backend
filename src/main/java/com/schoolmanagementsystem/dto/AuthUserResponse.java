package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.security.CurrentUser;
import java.util.List;

/**
 * The signed-in user, as returned by {@code GET /api/auth/me} and {@code POST /api/auth/login}.
 *
 * <p>{@code role} and {@code office} say which level of the seven-role model the caller sits at
 * ({@code SYSTEM}, {@code NATIONAL}, {@code ZONAL} or {@code SCHOOL}), {@code zone}/{@code school} say
 * which slice of it ({@code null} where it does not apply). {@code studentId} and {@code staffId}
 * name the person row behind the account and {@code classRepOf} the classes a representative fills
 * the register for (D17). {@code permissions} lists the {@code area:write} strings the SPA may show
 * buttons for and {@code provisionableRoles} the roles this account may hand out (D14/D16) - the server
 * still enforces every rule on its own.
 */
public record AuthUserResponse(
        Long id,
        String username,
        String role,
        String office,
        Reference zone,
        Reference school,
        Long studentId,
        Long staffId,
        List<RepresentedClassResponse> classRepOf,
        List<String> permissions,
        List<String> provisionableRoles) {

    public static AuthUserResponse from(CurrentUser user) {
        return new AuthUserResponse(
                user.id(),
                user.username(),
                user.role().name(),
                user.role().office().name(),
                user.zoneId() == null ? null : new Reference(user.zoneId(), user.zoneName()),
                user.schoolId() == null ? null : new Reference(user.schoolId(), user.schoolName()),
                user.studentId(),
                user.staffId(),
                user.classRepOf().stream()
                        .map(represented -> new RepresentedClassResponse(
                                represented.placementId(),
                                new Reference(represented.classId(), represented.className()),
                                new Reference(represented.termId(), represented.termName())))
                        .toList(),
                user.role().permissions(),
                user.role().provisionableRoles().stream().map(RoleEnum::name).toList());
    }

    public record RepresentedClassResponse(Long placementId, Reference schoolClass, Reference term) {}
}
