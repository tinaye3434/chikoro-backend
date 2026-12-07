package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;

public interface StudentEnrollmentRepository extends ActiveRepository<StudentEnrollment> {
    boolean existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrue(Long studentId, Long academicYearId, EnrollmentStatus status);
    boolean existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrueAndIdNot(Long studentId, Long academicYearId, EnrollmentStatus status, Long id);
    boolean existsByStudentIdAndClassAcademicYearId(Long studentId, Long classAcademicYearId);
    boolean existsByStudentIdAndClassAcademicYearIdAndStatusAndActiveTrue(Long studentId, Long classAcademicYearId, EnrollmentStatus status);
}
