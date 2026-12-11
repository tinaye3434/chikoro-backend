package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.School;
public interface SchoolRepository extends ActiveRepository<School> {
    boolean existsByNameIgnoreCase(String name);

    java.util.Optional<School> findFirstByNameIgnoreCaseAndActiveTrue(String name);
}
