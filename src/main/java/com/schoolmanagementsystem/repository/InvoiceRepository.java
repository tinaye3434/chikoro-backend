package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Invoice;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface InvoiceRepository extends ActiveRepository<Invoice> {
    boolean existsByInvoiceNumber(String invoiceNumber);

    /**
     * The invoice a billing run collides with (D19). Oldest first, so a report that names it is stable; a
     * term may legitimately hold more than one invoice per student, which is why this skips rather than
     * forbids.
     */
    Optional<Invoice> findFirstByStudentIdAndTermIdAndActiveTrueOrderByIdAsc(Long studentId, Long termId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select invoice from Invoice invoice where invoice.id = :id")
    Optional<Invoice> findByIdForUpdate(@Param("id") Long id);
}
