package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.InvoiceItemRequest;
import com.schoolmanagementsystem.dto.InvoiceRequest;
import com.schoolmanagementsystem.dto.InvoiceResponse;
import com.schoolmanagementsystem.entity.Invoice;
import com.schoolmanagementsystem.entity.InvoiceItem;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.enums.PaymentStatus;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.FeeTypeRepository;
import com.schoolmanagementsystem.repository.InvoiceRepository;
import com.schoolmanagementsystem.repository.PaymentRepository;
import com.schoolmanagementsystem.repository.StudentRepository;
import com.schoolmanagementsystem.repository.TermRepository;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.sameSchool;

@Service
public class InvoiceService extends BaseCrudService<Invoice, InvoiceResponse> {
    private final InvoiceRepository invoiceRepository;
    private final StudentRepository studentRepository;
    private final TermRepository termRepository;
    private final FeeTypeRepository feeTypeRepository;
    private final PaymentRepository paymentRepository;

    public InvoiceService(
            InvoiceRepository invoiceRepository,
            StudentRepository studentRepository,
            TermRepository termRepository,
            FeeTypeRepository feeTypeRepository,
            PaymentRepository paymentRepository) {
        super(invoiceRepository, "Invoice");
        this.invoiceRepository = invoiceRepository;
        this.studentRepository = studentRepository;
        this.termRepository = termRepository;
        this.feeTypeRepository = feeTypeRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional
    public InvoiceResponse create(InvoiceRequest request) {
        Invoice invoice = new Invoice();
        invoice.setInvoiceNumber(generateInvoiceNumber());
        invoice.setAmountPaid(BigDecimal.ZERO);
        return save(invoice, request, BigDecimal.ZERO);
    }

    @Transactional
    public InvoiceResponse update(Long id, InvoiceRequest request) {
        Invoice invoice = lockActive(id);
        BigDecimal completedPayments = completedPayments(id);
        if (completedPayments.signum() > 0 && invoice.getCurrency() != request.currency()) {
            throw new BusinessValidationException(
                    "Invoice currency cannot change after a completed payment");
        }
        return save(invoice, request, completedPayments);
    }

    private InvoiceResponse save(
            Invoice invoice, InvoiceRequest request, BigDecimal completedPayments) {
        Student student = require(studentRepository, request.studentId(), "Student");
        Term term = require(termRepository, request.termId(), "Term");
        sameSchool(student.getSchool().getId(), term.getAcademicYear().getSchool().getId(), "Term");

        BigDecimal total = request.items().stream()
                .map(InvoiceItemRequest::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.compareTo(completedPayments) < 0) {
            throw new BusinessValidationException(
                    "Invoice total cannot be less than completed payments");
        }

        invoice.setSchool(student.getSchool());
        invoice.setStudent(student);
        invoice.setTerm(term);
        invoice.setCurrency(request.currency());
        replaceItems(invoice, request);
        invoice.setTotalAmount(total);
        InvoiceTotals.apply(invoice, completedPayments);
        return toResponse(invoiceRepository.save(invoice));
    }

    private void replaceItems(Invoice invoice, InvoiceRequest request) {
        invoice.getItems().forEach(item -> item.setActive(false));
        for (InvoiceItemRequest requestedItem : request.items()) {
            InvoiceItem item = new InvoiceItem();
            item.setInvoice(invoice);
            item.setFeeType(require(
                    feeTypeRepository, requestedItem.feeTypeId(), "Fee type"));
            item.setAmount(requestedItem.amount());
            invoice.getItems().add(item);
        }
    }

    private Invoice lockActive(Long id) {
        Invoice invoice = invoiceRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Invoice not found: " + id));
        if (!invoice.isActive()) {
            throw new NotFoundException("Invoice not found: " + id);
        }
        return invoice;
    }

    private BigDecimal completedPayments(Long invoiceId) {
        return paymentRepository.sumActiveByInvoiceAndStatus(
                invoiceId, PaymentStatus.COMPLETED);
    }

    private String generateInvoiceNumber() {
        String number;
        do {
            number = "INV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (invoiceRepository.existsByInvoiceNumber(number));
        return number;
    }

    @Override
    protected InvoiceResponse toResponse(Invoice invoice) {
        return EntityMapper.invoice(invoice);
    }
}
