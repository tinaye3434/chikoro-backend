package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.entity.BaseEntity;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.service.BaseCrudService;
import jakarta.validation.Valid;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;

public abstract class BaseCrudController<E extends BaseEntity, Q, O> {
    private final BaseCrudService<E, O> service;

    protected BaseCrudController(BaseCrudService<E, O> service) {
        this.service = service;
    }

    protected abstract O createResource(Q request);

    protected abstract O updateResource(Long id, Q request);

    protected Specification<E> specification(QueryParameters parameters) {
        return null;
    }

    protected Set<String> sortableFields() {
        return Set.of("id", "createdAt", "updatedAt");
    }

    protected final Set<String> sortableFields(String... fields) {
        Set<String> allowed = new LinkedHashSet<>(Set.of("id", "createdAt", "updatedAt"));
        allowed.addAll(Set.of(fields));
        return Set.copyOf(allowed);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public O create(@Valid @RequestBody Q request) {
        return createResource(request);
    }

    @GetMapping("/{id}")
    public O get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping
    public Page<O> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id,asc") String sort,
            @RequestParam(required = false) Long schoolId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long termId,
            @RequestParam(required = false) Long classCourseId,
            @RequestParam(required = false) Long attendanceSessionId,
            @RequestParam(required = false) Long invoiceId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long academicYearId,
            @RequestParam(required = false) Long schoolClassId,
            @RequestParam(required = false) Long studentEnrollmentId,
            @RequestParam(required = false) Long programmeId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long lecturerId,
            @RequestParam(required = false) String staffType,
            @RequestParam(required = false) Boolean classRepresentative,
            @RequestParam(required = false) Long zoneId) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 100));
        QueryParameters parameters = new QueryParameters(
                schoolId,
                studentId,
                termId,
                classCourseId,
                attendanceSessionId,
                invoiceId,
                status,
                academicYearId,
                schoolClassId,
                studentEnrollmentId,
                programmeId,
                courseId,
                lecturerId,
                staffType,
                classRepresentative,
                zoneId);
        return service.list(
                PageRequest.of(safePage, safeSize, parseSort(sort)), specification(parameters));
    }

    @PutMapping("/{id}")
    public O update(@PathVariable Long id, @Valid @RequestBody Q request) {
        return updateResource(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    protected final <T extends Enum<T>> T parseEnum(String value, Class<T> enumType) {
        return value == null ? null : Enum.valueOf(enumType, value.toUpperCase(Locale.ROOT));
    }

    protected final Boolean parseBoolean(String value) {
        if (value == null) {
            return null;
        }
        if (value.equalsIgnoreCase("true")) {
            return true;
        }
        if (value.equalsIgnoreCase("false")) {
            return false;
        }
        throw new BusinessValidationException("Status must be true or false");
    }

    private Sort parseSort(String value) {
        String[] parts = value.split(",", -1);
        if (parts.length > 2 || parts[0].isBlank() || !sortableFields().contains(parts[0])) {
            throw new BusinessValidationException("Unsupported sort field: " + parts[0]);
        }
        Sort.Direction direction = Sort.Direction.ASC;
        if (parts.length == 2) {
            if (parts[1].equalsIgnoreCase("desc")) {
                direction = Sort.Direction.DESC;
            } else if (!parts[1].equalsIgnoreCase("asc")) {
                throw new BusinessValidationException("Sort direction must be asc or desc");
            }
        }
        return Sort.by(direction, parts[0]);
    }
}
