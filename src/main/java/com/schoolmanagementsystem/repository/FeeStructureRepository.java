package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.FeeStructure;
public interface FeeStructureRepository extends ActiveRepository<FeeStructure> {
    boolean existsBySchoolIdAndFeeTypeIdAndCurrency(Long schoolId, Long feeTypeId, com.schoolmanagementsystem.enums.CurrencyEnum currency);
}
