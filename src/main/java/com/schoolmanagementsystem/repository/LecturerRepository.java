package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Lecturer;
public interface LecturerRepository extends ActiveRepository<Lecturer> {
    boolean existsByUserId(Long userId);
}
