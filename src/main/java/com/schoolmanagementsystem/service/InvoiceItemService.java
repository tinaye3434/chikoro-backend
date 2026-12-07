package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.InvoiceItem;
import com.schoolmanagementsystem.repository.InvoiceItemRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InvoiceItemService extends BaseCrudService<InvoiceItem, ResourceResponse> {
    private final InvoiceItemRepository invoiceItemRepository;

    public InvoiceItemService(InvoiceItemRepository invoiceItemRepository) {
        super(invoiceItemRepository, "Invoice item");
        this.invoiceItemRepository = invoiceItemRepository;
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> byInvoice(Long invoiceId) {
        return invoiceItemRepository.findAllByInvoiceIdAndActiveTrue(invoiceId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    protected ResourceResponse toResponse(InvoiceItem invoiceItem) {
        return EntityMapper.map(invoiceItem);
    }
}
