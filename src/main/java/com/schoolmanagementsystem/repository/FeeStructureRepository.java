package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.FeeStructure;
import com.schoolmanagementsystem.enums.CurrencyEnum;

import java.util.Optional;

public interface FeeStructureRepository extends ActiveRepository<FeeStructure> {
    boolean existsByFeeTypeIdAndCurrency(Long feeTypeId, CurrencyEnum currency);

    /** The national price of one fee type in one currency (D13), read by a billing run (D19). */
    Optional<FeeStructure> findByFeeTypeIdAndCurrencyAndActiveTrue(
            Long feeTypeId, CurrencyEnum currency);
}