package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ClassAcademicYear;
public interface ClassAcademicYearRepository extends ActiveRepository<ClassAcademicYear> {
    boolean existsBySchoolClassIdAndAcademicYearId(Long schoolClassId, Long academicYearId);
}
