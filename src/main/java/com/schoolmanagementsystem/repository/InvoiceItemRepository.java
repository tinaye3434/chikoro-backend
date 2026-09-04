package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.InvoiceItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvoiceItemRepository extends JpaRepository<InvoiceItem,Long> {
}
