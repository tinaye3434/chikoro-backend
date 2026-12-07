package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.FeeType;
public interface FeeTypeRepository extends ActiveRepository<FeeType> {
    boolean existsByCodeIgnoreCase(String code);
}
