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

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
    private static final RequestPostProcessor ADMIN = user("security_admin").roles("ADMIN");
    private static final RequestPostProcessor LECTURER = user("security_lecturer").roles("LECTURER");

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
        return createUser(username, RoleEnum.ADMIN);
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
    void readsAreOpenToEveryRoleButWritesAreAdminOnly() throws Exception {
        mvc.perform(get("/api/schools").with(LECTURER)).andExpect(status().isOk());
        mvc.perform(post("/api/schools")
                        .with(LECTURER)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("Lecturer Attempt")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        mvc.perform(post("/api/schools")
                        .with(ADMIN)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("Admin Attempt")))
                .andExpect(status().isCreated());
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
    void userAndRoleAdministrationIsAdminOnly() throws Exception {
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
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.password").doesNotExist());

        mvc.perform(post("/api/schools")
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(schoolBody("Session Write")))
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
}
