package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Lecturer;
import java.util.Optional;

public interface LecturerRepository extends ActiveRepository<Lecturer> {
    boolean existsByUserId(Long userId);

    /** The person row behind a login, for the self-service scope of {@code GET /api/auth/me} (D16). */
    Optional<Lecturer> findByUserIdAndActiveTrue(Long userId);
}