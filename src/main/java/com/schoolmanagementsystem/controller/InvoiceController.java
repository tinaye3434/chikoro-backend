package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.BulkInvoiceReport;
import com.schoolmanagementsystem.dto.BulkInvoiceRequest;
import com.schoolmanagementsystem.dto.InvoiceRequest;
import com.schoolmanagementsystem.dto.InvoiceResponse;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Invoice;
import com.schoolmanagementsystem.enums.InvoiceStatus;
import com.schoolmanagementsystem.service.InvoiceBillingService;
import com.schoolmanagementsystem.service.InvoiceItemService;
import com.schoolmanagementsystem.service.InvoiceService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController
        extends BaseCrudController<Invoice, InvoiceRequest, InvoiceResponse> {
    private final InvoiceService invoiceService;
    private final InvoiceItemService invoiceItemService;
    private final InvoiceBillingService invoiceBillingService;
    private record Filter(
            Long schoolId, Long studentId, Long termId, InvoiceStatus status) {}

    public InvoiceController(
            InvoiceService invoiceService,
            InvoiceItemService invoiceItemService,
            InvoiceBillingService invoiceBillingService) {
        super(invoiceService);
        this.invoiceService = invoiceService;
        this.invoiceItemService = invoiceItemService;
        this.invoiceBillingService = invoiceBillingService;
    }

    @Override protected InvoiceResponse createResource(InvoiceRequest request) { return invoiceService.create(request); }
    @Override protected InvoiceResponse updateResource(Long id, InvoiceRequest request) { return invoiceService.update(id, request); }
    @Override protected Specification<Invoice> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.termId(),
                parseEnum(parameters.status(), InvoiceStatus.class));
        return Specifications.all(
                Specifications.equal("school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("term.id", filter.termId()),
                Specifications.equal("status", filter.status()));
    }
    @Override protected Set<String> sortableFields() {
        return sortableFields("invoiceNumber", "totalAmount", "amountPaid", "balance", "status");
    }

    @GetMapping("/{invoiceId}/items")
    public List<ResourceResponse> items(@PathVariable Long invoiceId) {
        invoiceService.get(invoiceId);
        return invoiceItemService.byInvoice(invoiceId);
    }

    /**
     * A billing run (D19): one term's invoice for every enrolled student of a school, a few of its classes,
     * or an explicit list. It answers with a per-student report instead of the envelope, like
     * {@code /api/imports} (see {@code specs/10-api-contract.md} §9); {@code dryRun} runs the same checks
     * and rolls them back. Security is unchanged: {@code SecurityConfig} already makes every
     * {@code POST /api/invoices/**} a school-office write behind CSRF, so this route inherits it.
     */
    @PostMapping("/bulk")
    public BulkInvoiceReport bulk(@Valid @RequestBody BulkInvoiceRequest request) {
        return invoiceBillingService.run(request);
    }
}
