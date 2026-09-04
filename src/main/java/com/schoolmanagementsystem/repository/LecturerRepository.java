package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Lecturer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LecturerRepository extends JpaRepository<Lecturer,Long> {
}
