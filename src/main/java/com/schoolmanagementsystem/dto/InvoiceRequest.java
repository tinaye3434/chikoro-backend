package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record InvoiceRequest(
        @NotNull Long studentId,
        @NotNull Long termId,
        @NotNull CurrencyEnum currency,
        @NotEmpty List<@Valid InvoiceItemRequest> items) {}
