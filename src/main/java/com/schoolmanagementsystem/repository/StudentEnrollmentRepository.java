package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.StudentEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentEnrollmentRepository extends JpaRepository<StudentEnrollment,Long> {
}
