package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.PaymentRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Payment;
import com.schoolmanagementsystem.enums.PaymentStatus;
import com.schoolmanagementsystem.service.PaymentService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController
        extends BaseCrudController<Payment, PaymentRequest, ResourceResponse> {
    private final PaymentService paymentService;
    private record Filter(Long schoolId, Long invoiceId, PaymentStatus status) {}

    public PaymentController(PaymentService paymentService) {
        super(paymentService);
        this.paymentService = paymentService;
    }

    @Override protected ResourceResponse createResource(PaymentRequest request) { return paymentService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, PaymentRequest request) { return paymentService.update(id, request); }
    @Override protected Specification<Payment> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.invoiceId(),
                parseEnum(parameters.status(), PaymentStatus.class));
        return Specifications.all(
                Specifications.equal("school.id", filter.schoolId()),
                Specifications.equal("invoice.id", filter.invoiceId()),
                Specifications.equal("status", filter.status()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("receiptNumber", "amount", "status"); }
}
