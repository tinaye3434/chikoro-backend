package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AnnualExamResult;
import java.util.List;
import java.util.Optional;
public interface AnnualExamResultRepository extends ActiveRepository<AnnualExamResult> {
    boolean existsByStudentEnrollmentIdAndCourseId(Long studentEnrollmentId, Long courseId);
    Optional<AnnualExamResult> findByStudentEnrollmentIdAndCourseId(Long studentEnrollmentId, Long courseId);

    List<AnnualExamResult> findByStudentEnrollmentIdAndActiveTrue(Long studentEnrollmentId);
}
