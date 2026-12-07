package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.AnnualExamResult;
public interface AnnualExamResultRepository extends ActiveRepository<AnnualExamResult> {
    boolean existsByStudentIdAndClassCourseId(Long studentId, Long classCourseId);
}
