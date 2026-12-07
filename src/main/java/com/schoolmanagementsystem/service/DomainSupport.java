package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.entity.BaseEntity;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.ActiveRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.Locale;

public final class DomainSupport {
    private DomainSupport() {}
    public static <T extends BaseEntity> T require(ActiveRepository<T> repository, Long id, String label) {
        return repository.findByIdAndActiveTrue(id).orElseThrow(() -> new NotFoundException(label + " not found: " + id));
    }
    public static <T extends BaseEntity> Page<T> list(ActiveRepository<T> repository, Pageable pageable) { return repository.findAllByActiveTrue(pageable); }
    public static <T extends BaseEntity> void delete(ActiveRepository<T> repository, Long id, String label) {
        T value = require(repository,id,label); value.setActive(false); repository.save(value);
    }
    public static void ordered(LocalDate start, LocalDate end, String label) {
        if (start == null || end == null || end.isBefore(start)) throw new BusinessValidationException(label + " end date must be on or after start date");
    }
    public static void sameSchool(Long expected, Long actual, String label) {
        if (!expected.equals(actual)) throw new BusinessValidationException(label + " belongs to another school");
    }

    public static String normalizedText(String value) {
        return value.trim();
    }

    public static String normalizedCode(String value) {
        return value.trim().toUpperCase(Locale.ROOT);
    }

    public static String normalizedEmail(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
