package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.PaymentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull Long invoiceId,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal amount,
        String receiptNumber,
        @NotNull PaymentStatus status) {}
