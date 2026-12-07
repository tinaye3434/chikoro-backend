package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Programme;
public interface ProgrammeRepository extends ActiveRepository<Programme> {
    boolean existsByCodeIgnoreCase(String code);
}
