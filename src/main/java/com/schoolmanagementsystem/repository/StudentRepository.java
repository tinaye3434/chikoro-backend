package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Student;
public interface StudentRepository extends ActiveRepository<Student> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByStudentNumber(String studentNumber);
    boolean existsByUserId(Long userId);
}
