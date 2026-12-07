package com.schoolmanagementsystem.controller;

import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

final class Specifications {
    private Specifications() {}

    static <E> Specification<E> equal(String path, Object value) {
        if (value == null) {
            return null;
        }
        return (root, query, builder) -> {
            jakarta.persistence.criteria.Path<?> current = root;
            for (String part : path.split("\\.")) {
                current = current.get(part);
            }
            return builder.equal(current, value);
        };
    }

    @SafeVarargs
    static <E> Specification<E> all(Specification<E>... specifications) {
        List<Specification<E>> present = new ArrayList<>();
        for (Specification<E> specification : specifications) {
            if (specification != null) {
                present.add(specification);
            }
        }
        Specification<E> result = null;
        for (Specification<E> specification : present) {
            result = result == null ? specification : result.and(specification);
        }
        return result;
    }
}
