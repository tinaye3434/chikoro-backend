package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.entity.BaseEntity;
import com.schoolmanagementsystem.exception.NotFoundException;
import com.schoolmanagementsystem.repository.ActiveRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.transaction.annotation.Transactional;

public abstract class BaseCrudService<E extends BaseEntity, O> {
    private final ActiveRepository<E> repository;
    private final String resourceName;

    protected BaseCrudService(ActiveRepository<E> repository, String resourceName) {
        this.repository = repository;
        this.resourceName = resourceName;
    }

    protected final ActiveRepository<E> repository() {
        return repository;
    }

    protected abstract O toResponse(E entity);

    protected final E requireActive(Long id) {
        return repository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new NotFoundException(resourceName + " not found: " + id));
    }

    @Transactional(readOnly = true)
    public O get(Long id) {
        return toResponse(requireActive(id));
    }

    @Transactional(readOnly = true)
    public Page<O> list(Pageable pageable, Specification<E> specification) {
        Specification<E> active = (root, query, builder) -> builder.isTrue(root.get("active"));
        Specification<E> filtered = specification == null ? active : active.and(specification);
        return repository.findAll(filtered, pageable).map(this::toResponse);
    }

    @Transactional
    public void delete(Long id) {
        E entity = requireActive(id);
        entity.setActive(false);
        repository.save(entity);
    }
}
