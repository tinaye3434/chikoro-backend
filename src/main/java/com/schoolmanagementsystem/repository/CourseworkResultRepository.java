package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.CourseworkResult;
public interface CourseworkResultRepository extends ActiveRepository<CourseworkResult> {
    boolean existsByStudentIdAndClassCourseIdAndTermId(Long studentId, Long classCourseId, Long termId);
}
