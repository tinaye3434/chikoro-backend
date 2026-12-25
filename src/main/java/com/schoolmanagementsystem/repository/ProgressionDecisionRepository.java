package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ProgressionDecision;
import java.util.Optional;
import java.util.List;
import com.schoolmanagementsystem.enums.ProgressionDecisionStatus;

public interface ProgressionDecisionRepository extends ActiveRepository<ProgressionDecision> {
    Optional<ProgressionDecision> findBySourceEnrollmentIdAndActiveTrue(Long sourceEnrollmentId);

    List<ProgressionDecision> findAllByActiveTrueAndStatus(ProgressionDecisionStatus status);

    boolean existsBySourceEnrollmentIdAndActiveTrue(Long sourceEnrollmentId);
}
