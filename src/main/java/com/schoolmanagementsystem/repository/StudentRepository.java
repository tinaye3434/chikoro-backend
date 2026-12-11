package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Student;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StudentRepository extends ActiveRepository<Student> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentNumber(String studentNumber);
    boolean existsByUserId(Long userId);

    /** The person row behind a login, for the self-service scope of {@code GET /api/auth/me} (D16). */
    Optional<Student> findByUserIdAndActiveTrue(Long userId);

    /**
     * The row a billing run locks before deciding whether the student is already billed (D19): two clerks
     * running the same batch would otherwise both see "no invoice" and both create one.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select student from Student student where student.id = :id")
    Optional<Student> findByIdForUpdate(@Param("id") Long id);
}