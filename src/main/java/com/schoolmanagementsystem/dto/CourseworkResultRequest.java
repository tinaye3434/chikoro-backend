package com.schoolmanagementsystem.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record CourseworkResultRequest(
        @NotNull Long studentId,
        @NotNull Long classCourseId,
        @NotNull Long termId,
        @NotNull @DecimalMin("0") BigDecimal mark,
        @NotNull @DecimalMin(value = "0", inclusive = false) BigDecimal maxMark) {}
