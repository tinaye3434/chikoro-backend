package com.schoolmanagementsystem;

import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.DevSeedRunner;
import com.schoolmanagementsystem.security.RolesBootstrap;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The {@code dev} profile seed ({@code application-dev.properties}, decisions D12/D15/D16): a fresh
 * database gets one working login per role - the super administrator from {@link RolesBootstrap} and the
 * national, zonal, school, lecturer, class representative and student accounts from
 * {@link DevSeedRunner} - each with the scope of its office, and a second boot adds nothing. It runs on
 * its own H2 database because the administrator seed is skipped as soon as an active super administrator
 * exists and another test context shares the default one.
 */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:bootstrap_admin;MODE=MariaDB;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE")
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class BootstrapAdminWorkflowTests {
    @Autowired MockMvc mvc;
    @Autowired UserRepository userRepository;
    @Autowired RolesBootstrap rolesBootstrap;
    @Autowired DevSeedRunner devSeedRunner;

    /** Read from the profile, never hard-coded here: the test proves the wiring, not a literal. */
    @Value("${app.security.bootstrap-admin-username}")
    String username;

    @Value("${app.security.bootstrap-admin-password}")
    String password;

    @Value("${app.seed.zone-name}")
    String zoneName;

    @Value("${app.seed.school-name}")
    String schoolName;

    @Value("${app.seed.national-admin}")
    String nationalAdmin;

    @Value("${app.seed.zonal-admin}")
    String zonalAdmin;

    @Value("${app.seed.school-admin}")
    String schoolAdmin;

    @Value("${app.seed.lecturer}")
    String lecturer;

    @Value("${app.seed.class-rep}")
    String classRep;

    @Value("${app.seed.student}")
    String student;

    /** The login runs inside a controller, so a leftover context would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    /** {@code username:password}, the format every seed property shares. */
    private static String user(String spec) {
        int separator = spec.indexOf(':');
        assertTrue(separator > 0, "the seed must be username:password: " + spec);
        return spec.substring(0, separator);
    }

    private static String secret(String spec) {
        return spec.substring(spec.indexOf(':') + 1);
    }

    private void login(String name, String secret, RoleEnum role) throws Exception {
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + name + "\",\"password\":\""
                                + secret + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(name))
                .andExpect(jsonPath("$.role").value(role.name()))
                .andExpect(jsonPath("$.office").value(role.office().name()));
    }

    @Test
    void theDevProfileSeedsOneWorkingLoginPerAdministratorRole() throws Exception {
        User superAdmin = userRepository.findByUsernameIgnoreCase(username).orElseThrow();
        assertTrue(superAdmin.isActive());
        assertEquals(RoleEnum.SUPER_ADMIN.name(), superAdmin.getRole().getName());
        assertNull(superAdmin.getZone(), "a system account belongs to no zone");
        assertNull(superAdmin.getSchool(), "a system account belongs to no school");
        login(username, password, RoleEnum.SUPER_ADMIN);

        User national = userRepository.findByUsernameIgnoreCase(user(nationalAdmin)).orElseThrow();
        assertEquals(RoleEnum.NATIONAL_ADMIN.name(), national.getRole().getName());
        assertNull(national.getZone(), "the national office belongs to no zone");
        assertNull(national.getSchool(), "the national office belongs to no school");
        login(user(nationalAdmin), secret(nationalAdmin), RoleEnum.NATIONAL_ADMIN);
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user(nationalAdmin) + "\",\"password\":\""
                                + secret(nationalAdmin) + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions",
                        org.hamcrest.Matchers.hasItems(
                                "zones:write", "catalogue:write", "zone-schools:write")));

        User zonal = userRepository.findByUsernameIgnoreCase(user(zonalAdmin)).orElseThrow();
        assertEquals(RoleEnum.ZONAL_ADMIN.name(), zonal.getRole().getName());
        assertNotNull(zonal.getZone(), "a zonal account carries its zone");
        assertEquals(zoneName, zonal.getZone().getName());
        assertNull(zonal.getSchool(), "a zonal account belongs to no school");
        login(user(zonalAdmin), secret(zonalAdmin), RoleEnum.ZONAL_ADMIN);
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user(zonalAdmin) + "\",\"password\":\""
                                + secret(zonalAdmin) + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permissions",
                        org.hamcrest.Matchers.hasItems("schools:write", "zone-schools:write")));

        User schoolOffice = userRepository.findByUsernameIgnoreCase(user(schoolAdmin)).orElseThrow();
        assertEquals(RoleEnum.SCHOOL_ADMIN.name(), schoolOffice.getRole().getName());
        assertNotNull(schoolOffice.getSchool(), "a school account carries its school");
        assertEquals(schoolName, schoolOffice.getSchool().getName());
        assertNull(schoolOffice.getZone(), "a school account is scoped by its school");
        login(user(schoolAdmin), secret(schoolAdmin), RoleEnum.SCHOOL_ADMIN);
    }

    /** The three people of a school carry one permission each, and the student carries none. */
    @Test
    void theSchoolLevelSeedsTheThreePeopleAndTheirPermissions() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user(lecturer) + "\",\"password\":\""
                                + secret(lecturer) + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.school.label").value(schoolName))
                .andExpect(jsonPath("$.permissions",
                        org.hamcrest.Matchers.hasItem("results:write")));

        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user(classRep) + "\",\"password\":\""
                                + secret(classRep) + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value(RoleEnum.CLASS_REP.name()))
                .andExpect(jsonPath("$.permissions",
                        org.hamcrest.Matchers.contains("attendance-records:write")));

        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + user(student) + "\",\"password\":\""
                                + secret(student) + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.school.label").value(schoolName))
                .andExpect(jsonPath("$.permissions").isEmpty());
    }

    @Test
    @Transactional(readOnly = true)
    void everySeededAccountCarriesOneOfTheSevenCanonicalRoles() {
        List<String> roles = userRepository.findAllByActiveTrue(Pageable.unpaged())
                .stream()
                .map(user -> user.getRole().getName())
                .distinct()
                .toList();
        assertTrue(roles.stream().allMatch(name -> RoleEnum.find(name).isPresent()),
                "every seeded account carries a canonical role: " + roles);
        assertTrue(roles.containsAll(List.of(
                        RoleEnum.SUPER_ADMIN.name(),
                        RoleEnum.NATIONAL_ADMIN.name(),
                        RoleEnum.ZONAL_ADMIN.name(),
                        RoleEnum.SCHOOL_ADMIN.name(),
                        RoleEnum.LECTURER.name(),
                        RoleEnum.CLASS_REP.name(),
                        RoleEnum.STUDENT.name())),
                "one account per seeded role: " + roles);
    }

    @Test
    void aSecondRunKeepsTheSeedIdempotent() {
        long before = userRepository.count();
        rolesBootstrap.run(null);
        devSeedRunner.run(null);
        assertEquals(before, userRepository.count());
    }
}