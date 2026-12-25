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
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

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

        List<InvoiceItem> items = request.items().stream().map(line -> item(invoice, line)).toList();
        BigDecimal total = items.stream()
                .map(InvoiceItem::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.precision() > 38) {
            throw new BusinessValidationException("Invoice total exceeds the supported amount");
        }
        if (total.compareTo(completedPayments) < 0) {
            throw new BusinessValidationException(
                    "Invoice total cannot be less than completed payments");
        }

        invoice.setSchool(student.getSchool());
        invoice.setStudent(student);
        invoice.setTerm(term);
        invoice.setCurrency(request.currency());
        invoice.getItems().forEach(item -> item.setActive(false));
        invoice.getItems().addAll(items);
        invoice.setTotalAmount(total);
        InvoiceTotals.apply(invoice, completedPayments);
        return toResponse(invoiceRepository.save(invoice));
    }

    private InvoiceItem item(Invoice invoice, InvoiceItemRequest requested) {
        BigDecimal unitPrice = requested.amount().setScale(2, RoundingMode.HALF_UP);
        if (unitPrice.signum() <= 0) {
            throw new BusinessValidationException("Unit price must be at least 0.01");
        }
        InvoiceItem item = new InvoiceItem();
        item.setInvoice(invoice);
        item.setFeeType(require(feeTypeRepository, requested.feeTypeId(), "Fee type"));
        item.setAmount(unitPrice);
        item.setQuantity(quantityOrOne(requested.quantity()));
        return item;
    }

    static int quantityOrOne(BigDecimal value) {
        if (value == null) return 1;
        try {
            int quantity = value.intValueExact();
            if (quantity > 0) return quantity;
        } catch (ArithmeticException ignored) {
            // A fractional quantity or a value outside the stored integer range.
        }
        throw new BusinessValidationException("Quantity must be a whole number between 1 and 2147483647");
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
