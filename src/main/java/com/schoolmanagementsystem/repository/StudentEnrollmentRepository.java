package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;

public interface StudentEnrollmentRepository extends ActiveRepository<StudentEnrollment> {
    boolean existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrue(Long studentId, Long academicYearId, EnrollmentStatus status);
    boolean existsByStudentIdAndClassAcademicYearAcademicYearIdAndStatusAndActiveTrueAndIdNot(Long studentId, Long academicYearId, EnrollmentStatus status, Long id);
    boolean existsByStudentIdAndClassAcademicYearId(Long studentId, Long classAcademicYearId);
    boolean existsByStudentIdAndClassAcademicYearIdAndStatusAndActiveTrue(Long studentId, Long classAcademicYearId, EnrollmentStatus status);

    /** One representative per class year (D17): the check runs on create and again on update. */
    boolean existsByClassAcademicYearIdAndClassRepresentativeTrueAndActiveTrue(Long classAcademicYearId);
    boolean existsByClassAcademicYearIdAndClassRepresentativeTrueAndActiveTrueAndIdNot(Long classAcademicYearId, Long id);

    /**
     * The class years a class representative speaks for: the scope of its self-service screens, read
     * once per login by {@code AppUserDetailsService} and flattened into the session.
     */
    @EntityGraph(attributePaths = {"classAcademicYear", "classAcademicYear.schoolClass",
            "classAcademicYear.academicYear"})
    List<StudentEnrollment> findByStudentIdAndClassRepresentativeTrueAndActiveTrue(Long studentId);

    /**
     * The roster of a billing run (D19): every actively enrolled student of these class years, in student
     * number order so a report is stable. The graph carries what the service reads after the repository
     * transaction has closed.
     */
    @EntityGraph(attributePaths = {"student", "classAcademicYear"})
    List<StudentEnrollment> findByClassAcademicYearIdInAndStatusAndActiveTrueOrderByStudentStudentNumberAsc(
            List<Long> classAcademicYearIds, EnrollmentStatus status);

    /** The same roster for a whole school: every enrolled student of one academic year. */
    @EntityGraph(attributePaths = {"student", "classAcademicYear"})
    List<StudentEnrollment>
            findByStatusAndActiveTrueAndStudentSchoolIdAndClassAcademicYearAcademicYearIdOrderByStudentStudentNumberAsc(
                    EnrollmentStatus status, Long schoolId, Long academicYearId);
}