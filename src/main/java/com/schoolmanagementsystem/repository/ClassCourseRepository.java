package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.ClassCourse;
public interface ClassCourseRepository extends ActiveRepository<ClassCourse> {
    boolean existsBySchoolClassIdAndTermIdAndCourseId(Long schoolClassId, Long termId, Long courseId);
}
