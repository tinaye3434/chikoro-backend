package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.enums.ResultStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import java.math.BigDecimal;
import java.math.RoundingMode;

final class ResultSupport {
    private static final BigDecimal PASS_PERCENTAGE = BigDecimal.valueOf(50);

    private ResultSupport() {}

    static ResultStatus statusFor(BigDecimal mark, BigDecimal maximumMark) {
        if (mark.compareTo(BigDecimal.ZERO) < 0
                || maximumMark.compareTo(BigDecimal.ZERO) <= 0
                || mark.compareTo(maximumMark) > 0) {
            throw new BusinessValidationException("Mark must be between zero and maxMark");
        }
        BigDecimal percentage = mark.multiply(BigDecimal.valueOf(100))
                .divide(maximumMark, 4, RoundingMode.HALF_UP);
        return percentage.compareTo(PASS_PERCENTAGE) >= 0
                ? ResultStatus.PASS
                : ResultStatus.FAIL;
    }
}
