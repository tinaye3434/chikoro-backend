package com.schoolmanagementsystem;

import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.RolesBootstrap;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The {@code dev} profile seed ({@code application-dev.properties}): a fresh database gets one super
 * administrator who can really log in, and a second boot does not add a duplicate. It runs on its own
 * H2 database because the seed is skipped as soon as <em>any</em> active admin exists, and another test
 * context shares the default one.
 */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:bootstrap_admin;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE")
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class BootstrapAdminWorkflowTests {
    @Autowired MockMvc mvc;
    @Autowired UserRepository userRepository;
    @Autowired RolesBootstrap rolesBootstrap;

    /** Read from the profile, never hard-coded here: the test proves the wiring, not a literal. */
    @Value("${app.security.bootstrap-admin-username}")
    String username;

    @Value("${app.security.bootstrap-admin-password}")
    String password;

    /** The login runs inside a controller, so a leftover context would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void theDevProfileSeedsOneAdministratorWhoCanLogIn() throws Exception {
        User seeded = userRepository.findByUsernameIgnoreCase(username).orElseThrow();
        assertTrue(seeded.isActive());
        assertEquals(RoleEnum.ADMIN.name(), seeded.getRole().getName());

        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.role").value(RoleEnum.ADMIN.name()));
    }

    @Test
    void aSecondRunKeepsTheSeedIdempotent() {
        long before = userRepository.count();
        rolesBootstrap.run(null);
        assertEquals(before, userRepository.count());
    }
}
