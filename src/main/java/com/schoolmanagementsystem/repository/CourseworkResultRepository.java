package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.CourseworkResult;
public interface CourseworkResultRepository extends ActiveRepository<CourseworkResult> {
    boolean existsByStudentIdAndClassCourseId(Long studentId, Long classCourseId);
}
