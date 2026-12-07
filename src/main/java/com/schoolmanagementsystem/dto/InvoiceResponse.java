package com.schoolmanagementsystem.dto;

import com.schoolmanagementsystem.enums.CurrencyEnum;
import com.schoolmanagementsystem.enums.InvoiceStatus;
import java.math.BigDecimal;
import java.util.List;

public record InvoiceResponse(
        Long id,
        String invoiceNumber,
        Reference school,
        Reference student,
        Reference term,
        CurrencyEnum currency,
        BigDecimal totalAmount,
        BigDecimal amountPaid,
        BigDecimal balance,
        InvoiceStatus status,
        List<InvoiceItemResponse> items,
        Audit audit) {}
