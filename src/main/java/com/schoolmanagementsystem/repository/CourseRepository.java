package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Course;
public interface CourseRepository extends ActiveRepository<Course> {
    boolean existsByCodeIgnoreCase(String code);
}
