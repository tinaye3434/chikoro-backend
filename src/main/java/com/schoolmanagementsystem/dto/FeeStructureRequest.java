package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * The price list is national reference data (decision D13): there is no {@code schoolId}, and the pair
 * {@code (feeTypeId, currency)} is unique across the country.
 */
public record FeeStructureRequest(
        @NotNull Long feeTypeId,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal amount,
        @NotNull CurrencyEnum currency) {}
