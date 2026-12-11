package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Staff;
import java.util.Optional;

public interface StaffRepository extends ActiveRepository<Staff> {
    boolean existsByUserId(Long userId);

    /** The person row behind a login, for the self-service scope of {@code GET /api/auth/me} (D16). */
    Optional<Staff> findByUserIdAndActiveTrue(Long userId);
}
