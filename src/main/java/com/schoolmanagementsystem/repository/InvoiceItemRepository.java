package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.InvoiceItem;
import java.util.List;

public interface InvoiceItemRepository extends ActiveRepository<InvoiceItem> {
    List<InvoiceItem> findAllByInvoiceIdAndActiveTrue(Long invoiceId);
}
