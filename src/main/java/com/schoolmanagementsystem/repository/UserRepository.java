package com.schoolmanagementsystem.repository;

import com.schoolmanagementsystem.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
public interface UserRepository extends ActiveRepository<User> {
    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByRoleNameIgnoreCaseAndActiveTrue(String roleName);

    /** Role, zone and school are all {@code LAZY} and {@code open-in-view} is off, so authentication
     * must join-fetch the whole scope of the principal in one query. */
    @EntityGraph(attributePaths = {"role", "zone", "school"})
    Optional<User> findByUsernameIgnoreCase(String username);
}
