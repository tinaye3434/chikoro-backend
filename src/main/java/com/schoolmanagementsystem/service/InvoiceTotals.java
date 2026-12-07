package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.entity.Invoice;
import com.schoolmanagementsystem.enums.InvoiceStatus;
import java.math.BigDecimal;

final class InvoiceTotals {
    private InvoiceTotals() {}

    static void apply(Invoice invoice, BigDecimal amountPaid) {
        invoice.setAmountPaid(amountPaid);
        invoice.setBalance(invoice.getTotalAmount().subtract(amountPaid));
        invoice.setStatus(statusFor(amountPaid, invoice.getTotalAmount()));
    }

    static InvoiceStatus statusFor(BigDecimal amountPaid, BigDecimal totalAmount) {
        if (amountPaid.signum() == 0) {
            return InvoiceStatus.UNPAID;
        }
        if (amountPaid.compareTo(totalAmount) >= 0) {
            return InvoiceStatus.PAID;
        }
        return InvoiceStatus.PARTIALLY_PAID;
    }
}
