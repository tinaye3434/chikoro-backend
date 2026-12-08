package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Role;
import java.util.Optional;
public interface RoleRepository extends ActiveRepository<Role> {
    boolean existsByNameIgnoreCase(String name);

    Optional<Role> findByNameIgnoreCase(String name);
}
