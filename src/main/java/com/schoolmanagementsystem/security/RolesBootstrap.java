package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Makes a fresh database usable: the seven canonical roles always exist, a role row the enum no longer
 * knows is retired, and the first super administrator is created from the environment when no active one
 * does yet. There is no default password anywhere in the repository - without
 * {@code APP_BOOTSTRAP_ADMIN_USERNAME}/{@code _PASSWORD} the app starts with no accounts, which is the
 * safe default.
 *
 * <p>Retiring is what lets the enum shrink (decision D16, where {@code GUARDIAN} went): a database that
 * still carries a row the enum does not know gets it soft-deleted here, so {@code RoleService} never has
 * to answer for a name no code path can grant.
 *
 * <p>The bootstrap account is declared by the environment, so it is promoted rather than duplicated when
 * the username already exists - a pre-D16 database called its first administrator
 * {@code NATIONAL_ADMIN}, and an operator who points the variable at that name means "this is the
 * platform administrator". The password is left untouched; only an account created here gets one.
 *
 * <p>Runs before {@code DevSeedRunner} ({@link Order}) because that one needs the roles this one seeds.
 */
@Component
@Order(1)
public class RolesBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(RolesBootstrap.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminUsername;
    private final String adminPassword;

    public RolesBootstrap(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.security.bootstrap-admin-username:}") String adminUsername,
            @Value("${app.security.bootstrap-admin-password:}") String adminPassword) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        for (RoleEnum role : RoleEnum.values()) {
            seedRole(role);
        }
        retireObsoleteRoles();
        seedAdmin();
    }

    private void seedRole(RoleEnum role) {
        if (roleRepository.existsByNameIgnoreCase(role.name())) {
            return;
        }
        Role entity = new Role();
        entity.setName(role.name());
        roleRepository.save(entity);
        log.info("Seeded role {}", role.name());
    }

    /** Soft-deletes a role row the enum dropped: reads filter {@code active = true}, so it disappears. */
    private void retireObsoleteRoles() {
        List<Role> roles = roleRepository.findAll();
        for (Role role : roles) {
            if (role.isActive() && RoleEnum.find(role.getName()).isEmpty()) {
                role.setActive(false);
                roleRepository.save(role);
                log.info("Retired role '{}': it is not part of the canonical set", role.getName());
            }
        }
    }

    private void seedAdmin() {
        if (!StringUtils.hasText(adminUsername) || !StringUtils.hasText(adminPassword)) {
            return;
        }
        String username = adminUsername.trim();
        Role superAdmin = roleRepository
                .findByNameIgnoreCase(RoleEnum.SUPER_ADMIN.name())
                .orElseThrow();
        User existing = userRepository.findByUsernameIgnoreCase(username).orElse(null);
        if (existing != null) {
            if (existing.isActive() && existing.getRole().getId().equals(superAdmin.getId())) {
                return;
            }
            existing.setRole(superAdmin);
            existing.setActive(true);
            userRepository.save(existing);
            log.warn("Promoted the bootstrap account '{}' to {}", username,
                    RoleEnum.SUPER_ADMIN.name());
            return;
        }
        if (userRepository.existsByRoleNameIgnoreCaseAndActiveTrue(
                RoleEnum.SUPER_ADMIN.name())) {
            return;
        }
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(adminPassword));
        user.setRole(superAdmin);
        userRepository.save(user);
        log.info("Created bootstrap super administrator '{}'", username);
    }
}