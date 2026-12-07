package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.User;
public interface UserRepository extends ActiveRepository<User> {
    boolean existsByUsernameIgnoreCase(String username);
}
