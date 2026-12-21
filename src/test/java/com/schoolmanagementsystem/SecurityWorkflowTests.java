package com.schoolmanagementsystem;

import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.security.CurrentUser;
import com.schoolmanagementsystem.service.UserService;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.hasItem;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The session-cookie contract in {@code specs/10-api-contract.md}: what an anonymous caller sees, what a
 * signed-in non-admin may do, what a real login produces, and what happens to live sessions when an
 * account is deleted or its password reset.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class SecurityWorkflowTests {
    private static final String PASSWORD = "password1";
    private static final RequestPostProcessor NATIONAL =
            user("security_national").roles("NATIONAL_ADMIN");
    private static final RequestPostProcessor ZONAL = user("security_zonal").roles("ZONAL_ADMIN");
    private static final RequestPostProcessor SCHOOL = user("security_school").roles("SCHOOL_ADMIN");
    /** All three offices at once, for the tests that are about the endpoint and not about the matrix. */
    private static final RequestPostProcessor ADMIN = user("security_admin")
            .roles("NATIONAL_ADMIN", "ZONAL_ADMIN", "SCHOOL_ADMIN");
    private static final RequestPostProcessor LECTURER = user("security_lecturer").roles("LECTURER");
    private static final RequestPostProcessor CLASS_REP = user("security_class_rep").roles("CLASS_REP");
    private static final RequestPostProcessor STUDENT = user("security_student").roles("STUDENT");
    /** The break-glass account: it may act in every column of the matrix (D16). */
    private static final RequestPostProcessor SUPER = user("security_super").roles("SUPER_ADMIN");

    @Autowired UserService users;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;
    @Autowired MockMvc mvc;
    @Autowired WebApplicationContext webContext;
    @Autowired
    @Qualifier("springSecurityFilterChain")
    FilterChainProxy springSecurityFilterChain;

    /** The login runs inside a controller, so a leftover context would leak into the next request. */
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private Long roleId(RoleEnum role) {
        return roleRepository
                .findByNameIgnoreCase(role.name())
                .orElseGet(() -> {
                    Role entity = new Role();
                    entity.setName(role.name());
                    return roleRepository.save(entity);
                })
                .getId();
    }

    private Long createUser(String username) {
        return createUser(username, RoleEnum.NATIONAL_ADMIN);
    }

    private Long createUser(String username, RoleEnum role) {
        return users.create(new UserRequest(username, PASSWORD, roleId(role))).id();
    }

    private Long userId(String username) {
        return userRepository.findByUsernameIgnoreCase(username).orElseThrow().getId();
    }

    private static String schoolBody(String name) {
        return "{\"name\":\"" + name + "\",\"status\":\"ACTIVE\"}";
    }

    private static String credentials(String username) {
        return "{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD + "\"}";
    }

    private static String programmeBody(String code) {
        return "{\"code\":\"" + code + "\",\"name\":\"Programme " + code
                + "\",\"durationYears\":3}";
    }

    private String userBody(String username, RoleEnum role) {
        return "{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD
                + "\",\"roleId\":" + roleId(role) + "}";
    }

    private MockHttpSession sessionFor(String username) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials(username)))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertNotNull(session, "login must open a session");
        return session;
    }

    @Test
    void anonymousRequestGetsTheErrorEnvelopeNotARedirect() throws Exception {
        mvc.perform(get("/api/schools"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication required"))
                .andExpect(jsonPath("$.path").value("/api/schools"));
    }

    @Test
    void readsAreOpenToEveryRoleButEachResourceHasExactlyOneWriterOffice() throws Exception {
        // A lecturer reads, but writes nothing anywhere in the matrix.
        mvc.perform(get("/api/schools").with(LECTURER)).andExpect(status().isOk());
        mvc.perform(post("/api/schools")
                        .with(LECTURER)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("Lecturer Attempt")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        // Schools belong to the zonal office ...
        mvc.perform(post("/api/schools")
                        .with(ZONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("Zonal Attempt")))
                .andExpect(status().isCreated());
        // ... and only to it: neither the school office nor the national office may write them.
        mvc.perform(post("/api/schools")
                        .with(SCHOOL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("School Attempt")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/schools")
                        .with(NATIONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("National Attempt")))
                .andExpect(status().isForbidden());

        // The national catalogue is the other way round: zonal reads it, national writes it.
        mvc.perform(get("/api/programmes").with(ZONAL)).andExpect(status().isOk());
        mvc.perform(post("/api/programmes")
                        .with(ZONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(programmeBody("ZONAL-1")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/programmes")
                        .with(NATIONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(programmeBody("NATIONAL-1")))
                .andExpect(status().isCreated());
    }

    @Test
    void provisioningIsDelegatedDownwardsAndRefusedUpwards() throws Exception {
        // A school office may create its own lecturers ...
        mvc.perform(post("/api/users")
                        .with(SCHOOL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userBody("school_makes_lecturer", RoleEnum.LECTURER)))
                .andExpect(status().isCreated());
        // ... but not another office's account (D14).
        mvc.perform(post("/api/users")
                        .with(SCHOOL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userBody("school_makes_national", RoleEnum.NATIONAL_ADMIN)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        // A class representative is one of the school's own people, so the school office seeds it (D17) ...
        mvc.perform(post("/api/users")
                        .with(SCHOOL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userBody("school_makes_rep", RoleEnum.CLASS_REP)))
                .andExpect(status().isCreated());
        // ... while a second break-glass administrator is a bootstrap decision, not a click (D16).
        mvc.perform(post("/api/users")
                        .with(NATIONAL)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(userBody("national_makes_super", RoleEnum.SUPER_ADMIN)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        // A lecturer may not touch account administration at all.
        mvc.perform(get("/api/users").with(LECTURER)).andExpect(status().isForbidden());
        mvc.perform(get("/api/users").with(ZONAL)).andExpect(status().isOk());
    }

    @Test
    void unsafeMethodsNeedTheCsrfHeader() throws Exception {
        mvc.perform(post("/api/schools")
                        .with(ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("No Csrf")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void userAndRoleAdministrationIsOfficeOnly() throws Exception {
        mvc.perform(get("/api/users").with(LECTURER)).andExpect(status().isForbidden());
        mvc.perform(get("/api/roles").with(LECTURER)).andExpect(status().isForbidden());
        mvc.perform(get("/api/users").with(ADMIN)).andExpect(status().isOk());
        mvc.perform(get("/api/roles").with(ADMIN)).andExpect(status().isOk());
    }

    @Test
    void loginOpensASessionThatTheRestOfTheApiHonours() throws Exception {
        createUser("login_success");
        MockHttpSession session = sessionFor("login_success");

        SecurityContext stored = (SecurityContext) session.getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        CurrentUser principal = (CurrentUser) stored.getAuthentication().getPrincipal();
        assertNull(principal.getPassword(), "the session must not keep the BCrypt hash");

        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("login_success"))
                .andExpect(jsonPath("$.role").value("NATIONAL_ADMIN"))
                .andExpect(jsonPath("$.office").value("NATIONAL"))
                .andExpect(jsonPath("$.permissions", hasItem("catalogue:write")))
                .andExpect(jsonPath("$.provisionableRoles", hasItem("CLASS_REP")))
                .andExpect(jsonPath("$.classRepOf").isEmpty())
                .andExpect(jsonPath("$.studentId").doesNotExist())
                .andExpect(jsonPath("$.staffId").doesNotExist())
                .andExpect(jsonPath("$.school").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());

        mvc.perform(post("/api/programmes")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(programmeBody("SESSION-1")))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid(), "logout must invalidate the session");
    }

    @Test
    void everySignedInRoleCanSignOutButAnAnonymousCallerCannot() throws Exception {
        createUser("login_lecturer", RoleEnum.LECTURER);
        MockHttpSession session = sessionFor("login_lecturer");

        mvc.perform(post("/api/auth/logout").session(session).with(csrf()))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid(), "logout must invalidate the session");

        mvc.perform(post("/api/auth/logout").with(csrf())).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordUnknownUserAndBlankPasswordStayIndistinguishable() throws Exception {
        createUser("login_wrong");
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"login_wrong\",\"password\":\"not-my-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid username or password"));
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"nobody_here\",\"password\":\"not-my-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid username or password"));
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"login_wrong\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void aSoftDeletedAccountCannotSignIn() throws Exception {
        createUser("login_deleted");
        users.delete(userId("login_deleted"));
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(credentials("login_deleted")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deletingAnAccountEndsItsLiveSessions() throws Exception {
        createUser("login_revoked");
        MockHttpSession session = sessionFor("login_revoked");
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk());

        users.delete(userId("login_revoked"));

        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication required"));
    }

    @Test
    void resettingAPasswordEndsTheTargetsLiveSessions() throws Exception {
        createUser("login_reset");
        MockHttpSession session = sessionFor("login_reset");
        Long targetId = userId("login_reset");

        mvc.perform(post("/api/users/" + targetId + "/password")
                        .with(ADMIN)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"brand-new-password\"}"))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"login_reset\",\"password\":\"brand-new-password\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void csrfEndpointHandsTheSpaAtMostOneTokenCookieAndDocsStayPublic() throws Exception {
        // @AutoConfigureMockMvc swaps the CSRF repository for a test double, so go through the real chain.
        MockMvc realChain = MockMvcBuilders.webAppContextSetup(webContext)
                .addFilters(springSecurityFilterChain)
                .build();
        MvcResult csrf = realChain.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        List<String> tokens = csrf.getResponse().getHeaders("Set-Cookie").stream()
                .filter(value -> value.startsWith("XSRF-TOKEN="))
                .toList();
        // Never two: the SPA echoes the cookie it kept, so a second Set-Cookie would leave it sending a
        // token the browser discarded. Zero is possible here because the test repository writes no cookie.
        assertTrue(tokens.size() <= 1, "at most one XSRF-TOKEN cookie: " + tokens);
        tokens.forEach(value -> assertFalse(value.toLowerCase().contains("httponly"), value));

        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk());
    }

    /**
     * The writer matrix of decisions D16/D17, proved without any fixture: a refused role is stopped by
     * the filter chain before the body is read (403), and an allowed one reaches bean validation and is
     * answered with 400 for the empty object. One request per column, so a rule that silently widened or
     * narrowed shows up as the wrong status.
     */
    @Test
    void theWriterMatrixGrantsEachColumnToExactlyItsRoles() throws Exception {
        // The security perimeter itself: only the super administrator defines a role (D16).
        assertPost("/api/roles", SUPER, 400);
        assertPost("/api/roles", NATIONAL, 403);
        assertPost("/api/roles", SCHOOL, 403);

        // The national catalogue, plus the super administrator's standing in every column.
        assertPost("/api/zones", NATIONAL, 400);
        assertPost("/api/zones", SUPER, 400);
        assertPost("/api/zones", ZONAL, 403);
        assertPost("/api/zones", SCHOOL, 403);

        // Schools belong to the zonal office.
        assertPost("/api/schools", ZONAL, 400);
        assertPost("/api/schools", SUPER, 400);
        assertPost("/api/schools", NATIONAL, 403);

        // The people and the money of a school.
        assertPost("/api/students", SCHOOL, 400);
        assertPost("/api/students", SUPER, 400);
        assertPost("/api/students", ZONAL, 403);
        assertPost("/api/invoices", SCHOOL, 400);
        assertPost("/api/invoices", LECTURER, 403);
    }

    /** The two narrow columns: a lecturer's marks, and a register a class representative may fill. */
    @Test
    void marksAndTheRegisterAreNarrowerThanTheSchoolOffice() throws Exception {
        // A register is opened by the school office or by the lecturer teaching the course ...
        assertPost("/api/attendance-sessions", LECTURER, 400);
        assertPost("/api/attendance-sessions", SCHOOL, 400);
        assertPost("/api/attendance-sessions", CLASS_REP, 403);
        assertPost("/api/attendance-sessions", STUDENT, 403);

        // ... and filled by those two or by the representative of that class year (D17).
        assertPost("/api/attendance-records", CLASS_REP, 400);
        assertPost("/api/attendance-records", LECTURER, 400);
        assertPost("/api/attendance-records", SCHOOL, 400);
        assertPost("/api/attendance-records", STUDENT, 403);

        // Marks are the lecturer's own: the school office lost the override (D16).
        assertPost("/api/coursework-results", LECTURER, 400);
        assertPost("/api/coursework-results", SUPER, 400);
        assertPost("/api/coursework-results", SCHOOL, 403);
        assertPost("/api/annual-exam-results", LECTURER, 400);
        assertPost("/api/annual-exam-results", SCHOOL, 403);
        assertPost("/api/annual-exam-results", CLASS_REP, 403);
    }

    /**
     * The zone-to-school mapping is a column of its own (D21): the national office may assign a school
     * to a zone although it may not edit the school, the zonal office and the super administrator keep
     * it, and the school office - which owns the school row itself - is refused. Neither id exists, so
     * a granted caller reaches the handler and is answered 404, which is how the column is proved
     * without a fixture.
     */
    @Test
    void theZoneToSchoolMappingIsSharedByTheTwoOfficesThatOwnItsSides() throws Exception {
        assertPut("/api/zones/999999/schools/999999", NATIONAL, 404);
        assertPut("/api/zones/999999/schools/999999", ZONAL, 404);
        assertPut("/api/zones/999999/schools/999999", SUPER, 404);
        assertPut("/api/zones/999999/schools/999999", SCHOOL, 403);
        assertPut("/api/zones/999999/schools/999999", LECTURER, 403);
        assertPut("/api/zones/999999/schools/999999", CLASS_REP, 403);
        assertPut("/api/zones/999999/schools/999999", STUDENT, 403);
    }

    /**
     * The super administrator writes every column through the one leading rule (D16 and
     * {@code WriteArea}): each request carries an empty body, so a granted caller reaches bean
     * validation (400) while a refused one is stopped by the chain before the body is read (403).
     */
    @Test
    void theSuperAdministratorWritesEveryColumnOfTheMatrix() throws Exception {
        for (String path : List.of(
                "/api/roles", "/api/users", "/api/zones", "/api/academic-years", "/api/terms",
                "/api/programmes", "/api/courses", "/api/fee-types", "/api/fee-structures",
                "/api/schools", "/api/school-classes", "/api/class-academic-years",
                "/api/class-courses", "/api/students", "/api/staff", "/api/student-enrollments",
                "/api/invoices", "/api/payments", "/api/attendance-sessions",
                "/api/attendance-records", "/api/coursework-results", "/api/annual-exam-results")) {
            assertPost(path, SUPER, 400);
        }
        // The one column whose write is a body-less command (D21): the super administrator reaches
        // the handler, which answers 404 for the two ids that do not exist.
        assertPut("/api/zones/999999/schools/999999", SUPER, 404);
    }


    /** One request, one expected status: the body is only ever read by a caller the column allows. */
    private void assertPost(String path, RequestPostProcessor caller, int expectedStatus)
            throws Exception {
        mvc.perform(post(path)
                        .with(caller)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().is(expectedStatus));
    }

    /** A body-less command: an allowed caller reaches the handler, a refused one is stopped (403). */
    private void assertPut(String path, RequestPostProcessor caller, int expectedStatus)
            throws Exception {
        mvc.perform(put(path).with(caller).with(csrf()))
                .andExpect(status().is(expectedStatus));
    }
}
