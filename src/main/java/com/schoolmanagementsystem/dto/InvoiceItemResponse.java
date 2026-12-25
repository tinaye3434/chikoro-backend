package com.schoolmanagementsystem.dto;

import java.math.BigDecimal;

public record InvoiceItemResponse(
        Long id, Reference feeType, BigDecimal amount, int quantity, BigDecimal unitPrice) {}
