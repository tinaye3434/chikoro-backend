package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ProgrammeEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface ProgrammeEnrollmentRepository extends ActiveRepository<ProgrammeEnrollment> {
    boolean existsByStudentIdAndActiveTrue(Long studentId);

    boolean existsByStudentIdAndStatusAndActiveTrue(Long studentId, EnrollmentStatus status);
    boolean existsByStudentIdAndStatusAndActiveTrueAndIdNot(Long studentId, EnrollmentStatus status, Long id);
    boolean existsByPreviousEnrollmentIdAndActiveTrue(Long previousId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from ProgrammeEnrollment e where e.id = :id and e.active = true")
    Optional<ProgrammeEnrollment> lockById(Long id);
}
