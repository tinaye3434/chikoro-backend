package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record AnnualExamResultRequest(
        @NotNull Long studentEnrollmentId,
        @NotNull Long courseId,
        @NotNull @DecimalMin("0") BigDecimal mark,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal maxMark) {}
