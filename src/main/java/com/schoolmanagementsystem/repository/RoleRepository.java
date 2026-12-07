package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.Role;
public interface RoleRepository extends ActiveRepository<Role> {
    boolean existsByNameIgnoreCase(String name);
}
