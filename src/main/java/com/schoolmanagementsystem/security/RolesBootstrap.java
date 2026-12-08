package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Makes a fresh database usable: the four canonical roles always exist, and the first administrator is
 * created from the environment when no active admin does yet. There is no default password anywhere in
 * the repository — without {@code APP_BOOTSTRAP_ADMIN_USERNAME}/{@code _PASSWORD} the app starts with no
 * accounts, which is the safe default.
 */
@Component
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

    private void seedAdmin() {
        if (!StringUtils.hasText(adminUsername) || !StringUtils.hasText(adminPassword)) {
            return;
        }
        String username = adminUsername.trim();
        if (userRepository.existsByUsernameIgnoreCase(username)
                || userRepository.existsByRoleNameIgnoreCaseAndActiveTrue(RoleEnum.ADMIN.name())) {
            return;
        }
        Role admin = roleRepository.findByNameIgnoreCase(RoleEnum.ADMIN.name()).orElseThrow();
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(adminPassword));
        user.setRole(admin);
        userRepository.save(user);
        log.info("Created bootstrap administrator '{}'", username);
    }
}
