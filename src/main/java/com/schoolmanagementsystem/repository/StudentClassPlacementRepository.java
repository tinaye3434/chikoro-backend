package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.StudentClassPlacement;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.EntityGraph;

public interface StudentClassPlacementRepository extends ActiveRepository<StudentClassPlacement> {
    boolean existsByStudentEnrollmentIdAndTermId(Long studentEnrollmentId, Long termId);

    Optional<StudentClassPlacement> findByStudentEnrollmentIdAndTermId(Long studentEnrollmentId, Long termId);

    boolean existsByStudentEnrollmentStudentIdAndSchoolClassIdAndTermIdAndStudentEnrollmentStatusAndActiveTrue(
            Long studentId,
            Long schoolClassId,
            Long termId,
            com.schoolmanagementsystem.enums.EnrollmentStatus status);

    boolean existsByStudentEnrollmentStudentIdAndTermIdAndStudentEnrollmentStatusAndActiveTrue(
            Long studentId, Long termId, EnrollmentStatus status);

    boolean existsBySchoolClassIdAndTermIdAndClassRepresentativeTrueAndActiveTrue(
            Long schoolClassId, Long termId);

    boolean existsBySchoolClassIdAndTermIdAndClassRepresentativeTrueAndActiveTrueAndIdNot(
            Long schoolClassId, Long termId, Long id);

    @Query("""
            select (count(p) > 0) from StudentClassPlacement p, ClassCourse offering
            where p.studentEnrollment.id = :enrollmentId
              and p.active = true and p.studentEnrollment.active = true
              and offering.active = true
              and offering.schoolClass.id = p.schoolClass.id
              and offering.term.id = p.term.id
              and offering.course.id = :courseId
            """)
    boolean courseWasOffered(Long enrollmentId, Long courseId);

    @EntityGraph(attributePaths = {"studentEnrollment.student"})
    List<StudentClassPlacement> findByTermIdAndStudentEnrollmentStatusAndStudentEnrollmentStudentSchoolIdAndActiveTrueOrderByStudentEnrollmentStudentStudentNumberAsc(
            Long termId, EnrollmentStatus status, Long schoolId);

    @EntityGraph(attributePaths = {"studentEnrollment.student"})
    List<StudentClassPlacement> findByTermIdAndSchoolClassIdInAndStudentEnrollmentStatusAndActiveTrueOrderByStudentEnrollmentStudentStudentNumberAsc(
            Long termId, List<Long> schoolClassIds, EnrollmentStatus status);

    @EntityGraph(attributePaths = {"schoolClass", "term"})
    List<StudentClassPlacement> findByStudentEnrollmentStudentIdAndClassRepresentativeTrueAndActiveTrue(
            Long studentId);
}
