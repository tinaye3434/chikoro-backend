package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ClassCourse;
public interface ClassCourseRepository extends ActiveRepository<ClassCourse> {
    boolean existsByClassAcademicYearIdAndCourseId(Long classAcademicYearId, Long courseId);
}
