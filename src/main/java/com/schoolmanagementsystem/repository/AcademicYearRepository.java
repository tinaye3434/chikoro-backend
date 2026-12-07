package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AcademicYear;
import java.util.Optional;

public interface AcademicYearRepository extends ActiveRepository<AcademicYear> {
    boolean existsBySchoolIdAndNameIgnoreCase(Long schoolId, String name);
    Optional<AcademicYear> findByIdAndActiveTrue(Long id);
}
