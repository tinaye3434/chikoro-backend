package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AcademicYear;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AcademicYearRepository extends ActiveRepository<AcademicYear> {
    boolean existsByNameIgnoreCase(String name);

    List<AcademicYear> findAllByActiveTrueOrderByStartDateAsc();
}
