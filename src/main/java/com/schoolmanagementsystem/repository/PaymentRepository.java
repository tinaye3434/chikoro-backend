package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Payment;
import com.schoolmanagementsystem.enums.PaymentStatus;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends ActiveRepository<Payment> {
    boolean existsByReceiptNumber(String receiptNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select payment from Payment payment where payment.id = :id and payment.active = true")
    Optional<Payment> findActiveByIdForUpdate(@Param("id") Long id);

    @Query("""
            select coalesce(sum(payment.amount), 0)
            from Payment payment
            where payment.invoice.id = :invoiceId
              and payment.status = :status
              and payment.active = true
            """)
    BigDecimal sumActiveByInvoiceAndStatus(
            @Param("invoiceId") Long invoiceId, @Param("status") PaymentStatus status);

    @Query("""
            select coalesce(sum(payment.amount), 0)
            from Payment payment
            where payment.invoice.id = :invoiceId
              and payment.status = :status
              and payment.active = true
              and payment.id <> :excludedPaymentId
            """)
    BigDecimal sumActiveByInvoiceAndStatusExcludingPayment(
            @Param("invoiceId") Long invoiceId,
            @Param("status") PaymentStatus status,
            @Param("excludedPaymentId") Long excludedPaymentId);

    long countByInvoiceIdAndStatusAndActiveTrue(Long invoiceId, PaymentStatus status);
}
