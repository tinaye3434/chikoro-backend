package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import java.util.Optional;
import java.util.List;

public interface StudentEnrollmentRepository extends ActiveRepository<StudentEnrollment> {
    List<StudentEnrollment> findByProgrammeEnrollmentIdAndActiveTrueOrderByAcademicYearStartDateAsc(Long enrollmentId);
    boolean existsByStudentIdAndAcademicYearId(Long studentId, Long academicYearId);

    Optional<StudentEnrollment> findByStudentIdAndAcademicYearIdAndActiveTrue(Long studentId, Long academicYearId);
    Optional<StudentEnrollment> findFirstByStudentIdAndAcademicYearIdAndProgrammeEnrollmentStatusAndActiveTrue(
            Long studentId, Long academicYearId, EnrollmentStatus status);

    /** One active ENROLLED row per student and academic year: checked on create and again on update. */
    boolean existsByStudentIdAndAcademicYearIdAndStatusAndActiveTrue(Long studentId, Long academicYearId, EnrollmentStatus status);
    boolean existsByStudentIdAndAcademicYearIdAndStatusAndActiveTrueAndIdNot(Long studentId, Long academicYearId, EnrollmentStatus status, Long id);

}
