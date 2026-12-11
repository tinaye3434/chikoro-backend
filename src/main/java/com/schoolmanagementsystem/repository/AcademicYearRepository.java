package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AcademicYear;

public interface AcademicYearRepository extends ActiveRepository<AcademicYear> {
    boolean existsByNameIgnoreCase(String name);
}