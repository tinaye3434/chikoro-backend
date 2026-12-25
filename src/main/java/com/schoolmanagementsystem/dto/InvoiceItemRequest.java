package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record InvoiceItemRequest(
        @NotNull Long feeTypeId,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal amount,
        BigDecimal quantity) {
    public InvoiceItemRequest(Long feeTypeId, BigDecimal amount) {
        this(feeTypeId, amount, null);
    }
}
