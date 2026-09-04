package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.SchoolClass;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SchoolClassRepository extends JpaRepository<SchoolClass,Long> {
}
