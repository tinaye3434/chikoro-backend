package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.PaymentRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Invoice;
import com.schoolmanagementsystem.entity.Payment;
import com.schoolmanagementsystem.enums.PaymentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.InvoiceRepository;
import com.schoolmanagementsystem.repository.PaymentRepository;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class PaymentService extends BaseCrudService<Payment, ResourceResponse> {
    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;

    public PaymentService(
            PaymentRepository paymentRepository, InvoiceRepository invoiceRepository) {
        super(paymentRepository, "Payment");
        this.paymentRepository = paymentRepository;
        this.invoiceRepository = invoiceRepository;
    }

    @Transactional
    public ResourceResponse create(PaymentRequest request) {
        Invoice invoice = lockInvoices(request.invoiceId()).getFirst();
        requireActiveInvoice(invoice);
        String receiptNumber = requestedOrGeneratedReceipt(request.receiptNumber());
        ensureReceiptAvailable(receiptNumber, null);

        Payment payment = new Payment();
        payment.setReceiptNumber(receiptNumber);
        applyRequest(payment, request, invoice);
        verifyPaymentTotal(payment, null);
        Payment saved = paymentRepository.saveAndFlush(payment);
        recalculate(invoice);
        return toResponse(saved);
    }

    @Transactional
    public ResourceResponse update(Long id, PaymentRequest request) {
        Payment payment = lockPayment(id);
        Long oldInvoiceId = payment.getInvoice().getId();
        List<Invoice> lockedInvoices = lockInvoices(oldInvoiceId, request.invoiceId());
        Invoice oldInvoice = findLocked(lockedInvoices, oldInvoiceId);
        Invoice newInvoice = findLocked(lockedInvoices, request.invoiceId());
        requireActiveInvoice(newInvoice);

        if (request.receiptNumber() != null && !request.receiptNumber().isBlank()) {
            String receiptNumber = normalizedText(request.receiptNumber());
            ensureReceiptAvailable(receiptNumber, payment);
            payment.setReceiptNumber(receiptNumber);
        }

        applyRequest(payment, request, newInvoice);
        verifyPaymentTotal(payment, payment.getId());
        Payment saved = paymentRepository.saveAndFlush(payment);
        recalculate(oldInvoice);
        if (!oldInvoice.getId().equals(newInvoice.getId())) {
            recalculate(newInvoice);
        }
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Payment payment = lockPayment(id);
        Invoice invoice = lockInvoices(payment.getInvoice().getId()).getFirst();
        payment.setActive(false);
        paymentRepository.saveAndFlush(payment);
        recalculate(invoice);
    }

    private void applyRequest(Payment payment, PaymentRequest request, Invoice invoice) {
        payment.setInvoice(invoice);
        payment.setSchool(invoice.getSchool());
        payment.setAmount(request.amount());
        payment.setStatus(request.status());
    }

    private void verifyPaymentTotal(Payment payment, Long excludedPaymentId) {
        if (payment.getStatus() != PaymentStatus.COMPLETED) {
            return;
        }
        BigDecimal otherPayments = excludedPaymentId == null
                ? completedPayments(payment.getInvoice().getId())
                : paymentRepository.sumActiveByInvoiceAndStatusExcludingPayment(
                        payment.getInvoice().getId(),
                        PaymentStatus.COMPLETED,
                        excludedPaymentId);
        if (otherPayments.add(payment.getAmount())
                        .compareTo(payment.getInvoice().getTotalAmount())
                > 0) {
            throw new BusinessValidationException(
                    "Completed payments cannot exceed invoice total");
        }
    }

    private void recalculate(Invoice invoice) {
        InvoiceTotals.apply(invoice, completedPayments(invoice.getId()));
        invoiceRepository.save(invoice);
    }

    private BigDecimal completedPayments(Long invoiceId) {
        return paymentRepository.sumActiveByInvoiceAndStatus(
                invoiceId, PaymentStatus.COMPLETED);
    }

    private Payment lockPayment(Long id) {
        return paymentRepository.findActiveByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Payment not found: " + id));
    }

    private List<Invoice> lockInvoices(Long... invoiceIds) {
        List<Long> orderedIds = new ArrayList<>(List.of(invoiceIds));
        orderedIds = orderedIds.stream().distinct().sorted().toList();
        List<Invoice> invoices = new ArrayList<>();
        for (Long invoiceId : orderedIds) {
            invoices.add(invoiceRepository.findByIdForUpdate(invoiceId)
                    .orElseThrow(() -> new NotFoundException("Invoice not found: " + invoiceId)));
        }
        invoices.sort(Comparator.comparing(Invoice::getId));
        return invoices;
    }

    private Invoice findLocked(List<Invoice> invoices, Long id) {
        return invoices.stream()
                .filter(invoice -> invoice.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Invoice not found: " + id));
    }

    private void requireActiveInvoice(Invoice invoice) {
        if (!invoice.isActive()) {
            throw new NotFoundException("Invoice not found: " + invoice.getId());
        }
    }

    private String requestedOrGeneratedReceipt(String requestedReceipt) {
        return requestedReceipt == null || requestedReceipt.isBlank()
                ? generateReceiptNumber()
                : normalizedText(requestedReceipt);
    }

    private void ensureReceiptAvailable(String receiptNumber, Payment current) {
        if ((current == null || !current.getReceiptNumber().equals(receiptNumber))
                && paymentRepository.existsByReceiptNumber(receiptNumber)) {
            throw new ConflictException("Receipt number already exists");
        }
    }

    private String generateReceiptNumber() {
        String number;
        do {
            number = "RCT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (paymentRepository.existsByReceiptNumber(number));
        return number;
    }

    @Override
    protected ResourceResponse toResponse(Payment payment) {
        return EntityMapper.map(payment);
    }
}
