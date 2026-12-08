package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
public interface UserRepository extends ActiveRepository<User> {
    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByRoleNameIgnoreCaseAndActiveTrue(String roleName);

    /** Role is {@code LAZY} and {@code open-in-view} is off, so authentication must join-fetch it. */
    @EntityGraph(attributePaths = "role")
    Optional<User> findByUsernameIgnoreCase(String username);
}
