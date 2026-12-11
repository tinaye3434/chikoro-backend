package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Zone;
import java.util.Optional;

public interface ZoneRepository extends ActiveRepository<Zone> {
    boolean existsByNameIgnoreCase(String name);

    Optional<Zone> findFirstByNameIgnoreCaseAndActiveTrue(String name);
}
