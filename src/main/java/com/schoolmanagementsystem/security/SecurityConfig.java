package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.enums.WriteArea;
import java.util.Arrays;
import java.util.List;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.session.SessionRegistryImpl;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.RegisterSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextHolderFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.session.HttpSessionEventPublisher;

/**
 * Session-cookie authentication for the SPA (decision D8) and the writer matrix of the seven-role model
 * (decisions D16 and D17):
 * <ul>
 *   <li>{@code POST /api/auth/login} authenticates against {@link AppUserDetailsService} and stores the
 *       principal in the {@code SCHOOLSESSION} session - the browser never sees a password or a token.</li>
 *   <li>Unsafe methods need the {@code X-XSRF-TOKEN} header echoing the {@code XSRF-TOKEN} cookie.</li>
 *   <li>Reads are open to every signed-in role: a school office reads the national calendar, it just
 *       cannot change it.</li>
 *   <li>The national office keeps the national reference data, the zonal office the schools, the school
 *       office the people and the money. The super administrator writes every column by definition:
 *       the columns are {@code WriteArea} and each rule below takes its roles from
 *       {@code RoleEnum.mayWrite}, never from a hand-written list.</li>
 *   <li>Two columns are narrower than the office that sits over them (D16): marks belong to the lecturer
 *       who teaches the course, and the register to the lecturer or the class representative of that
 *       class (for its academic year) - the school office can no longer override a mark.</li>
 *   <li>The zone-to-school mapping is a column of its own (D21): the national office and the zonal office
 *       share {@code PUT /api/zones/{zoneId}/schools/{schoolId}}, the one write both sides of the
 *       hierarchy own.</li>
 *   <li>{@code /api/users} is the delegated exception: every office may call it and {@code UserService}
 *       caps whom each may provision (D14); {@code /api/roles} is the security perimeter itself, so only
 *       the super administrator writes it.</li>
 *   <li>Anything else that writes is refused rather than falling through to "signed in".</li>
 *   <li><em>Which rows</em> of a resource a caller may touch (this school, this zone, this student) is
 *       row-level scoping, T1c; today every office of a level sees the whole level.</li>
 * </ul>
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    /** Every administrator login: never a lecturer, a class representative or a student. */
    private static final String[] OFFICES = Arrays.stream(RoleEnum.values())
            .filter(RoleEnum::isOfficeRole)
            .map(RoleEnum::name)
            .toArray(String[]::new);
    /** A role row <em>is</em> the security perimeter (D16): only the break-glass account defines one. */
    private static final String[] ROLE_ADMINISTRATION = {"/api/roles/**"};
    /** Reference data of the whole country, written by the national office. */
    private static final String[] NATIONAL_CATALOGUE = {
        "/api/zones/**",
        "/api/academic-years/**",
        "/api/terms/**",
        "/api/programmes/**",
        "/api/courses/**",
        "/api/fee-types/**",
        "/api/fee-structures/**"
    };
    /** The people, the classes and the money of one school: written by its school office. */
    private static final String[] SCHOOL_DATA = {
        "/api/school-classes/**",
        "/api/class-courses/**",
        "/api/students/**",
        "/api/staff/**",
        "/api/student-enrollments/**",
        "/api/progression-reviews/**",
        "/api/invoices/**",
        "/api/payments/**"
    };
    /** A register is opened by the school office or by the lecturer teaching the course. */
    private static final String[] ATTENDANCE_SESSIONS = {"/api/attendance-sessions/**"};
    /** ... and filled by those two or by the class representative of that class for its year (D17). */
    private static final String[] ATTENDANCE_RECORDS = {"/api/attendance-records/**"};
    /** Marks are the lecturer's own (D16): the school office lost the override. */
    private static final String[] RESULTS = {
        "/api/coursework-results/**",
        "/api/annual-exam-results/**"
    };
    private static final String[] PUBLIC = {
        "/api/auth/login",
        "/api/auth/csrf",
        "/v3/api-docs/**",
        "/swagger-ui/**",
        "/swagger-ui.html",
        "/error"
    };

    /**
     * The roles that may write one column, read off {@link RoleEnum#mayWrite(WriteArea)}: the matrix
     * lives in the enum, not in this file, so a column can never be widened here without saying so
     * there. The super administrator is in every column by definition (D16).
     */
    private static String[] writers(WriteArea area) {
        return Arrays.stream(RoleEnum.values())
                .filter(role -> role.mayWrite(area))
                .map(RoleEnum::name)
                .toArray(String[]::new);
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            SpaCsrfTokenRequestHandler csrfTokenRequestHandler,
            CsrfTokenRepository csrfTokenRepository,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler,
            RevokedSessionFilter revokedSessionFilter,
            SessionAuthenticationStrategy sessionAuthenticationStrategy) throws Exception {
        http.csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        .csrfTokenRequestHandler(csrfTokenRequestHandler))
                .sessionManagement(session ->
                        session.sessionAuthenticationStrategy(sessionAuthenticationStrategy))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(PUBLIC).permitAll()
                        // Signing out and "who am I" belong to the session, not to a resource: any
                        // signed-in role may call them (the write rules below would demand an office).
                        .requestMatchers("/api/auth/me", "/api/auth/logout").authenticated()
                        // Account and role administration is readable by every office (the user form
                        // needs the role list); only the write rules below narrow it.
                        .requestMatchers(HttpMethod.GET, "/api/users/**", "/api/roles/**")
                        .hasAnyRole(OFFICES)
                        // Delegated provisioning (D14): every office reaches the endpoint, UserService
                        // decides which roles it may hand out.
                        .requestMatchers("/api/users/**").hasAnyRole(writers(WriteArea.USERS))
                        // The importer writes several resources at once: gated by office here, by
                        // ownership in the service. Reading its catalogue stays open to every role.
                        .requestMatchers(HttpMethod.GET, "/api/imports/**").authenticated()
                        .requestMatchers("/api/imports/**").hasAnyRole(writers(WriteArea.IMPORTS))
                        // The writer matrix (D16): each column names exactly the roles that
                        // RoleEnum.mayWrite grants it, so the super administrator is in all of them.
                        // The zone-to-school mapping is its own column (D21), shared by the two offices
                        // that own its sides; it has to precede /api/zones/** below, whose CATALOGUE
                        // writers would otherwise refuse the zonal office.
                        .requestMatchers(HttpMethod.PUT, "/api/zones/*/schools/*")
                        .hasAnyRole(writers(WriteArea.ZONE_SCHOOLS))
                        .requestMatchers(HttpMethod.POST, ROLE_ADMINISTRATION)
                        .hasAnyRole(writers(WriteArea.ROLES))
                        .requestMatchers(HttpMethod.PUT, ROLE_ADMINISTRATION)
                        .hasAnyRole(writers(WriteArea.ROLES))
                        .requestMatchers(HttpMethod.DELETE, ROLE_ADMINISTRATION)
                        .hasAnyRole(writers(WriteArea.ROLES))
                        .requestMatchers(HttpMethod.POST, NATIONAL_CATALOGUE)
                        .hasAnyRole(writers(WriteArea.CATALOGUE))
                        .requestMatchers(HttpMethod.PUT, NATIONAL_CATALOGUE)
                        .hasAnyRole(writers(WriteArea.CATALOGUE))
                        .requestMatchers(HttpMethod.DELETE, NATIONAL_CATALOGUE)
                        .hasAnyRole(writers(WriteArea.CATALOGUE))
                        .requestMatchers(HttpMethod.POST, "/api/schools/**")
                        .hasAnyRole(writers(WriteArea.SCHOOLS))
                        .requestMatchers(HttpMethod.PUT, "/api/schools/**")
                        .hasAnyRole(writers(WriteArea.SCHOOLS))
                        .requestMatchers(HttpMethod.DELETE, "/api/schools/**")
                        .hasAnyRole(writers(WriteArea.SCHOOLS))
                        .requestMatchers(HttpMethod.POST, SCHOOL_DATA)
                        .hasAnyRole(writers(WriteArea.SCHOOL_DATA))
                        .requestMatchers(HttpMethod.PUT, SCHOOL_DATA)
                        .hasAnyRole(writers(WriteArea.SCHOOL_DATA))
                        .requestMatchers(HttpMethod.DELETE, SCHOOL_DATA)
                        .hasAnyRole(writers(WriteArea.SCHOOL_DATA))
                        .requestMatchers(HttpMethod.POST, ATTENDANCE_SESSIONS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_SESSIONS))
                        .requestMatchers(HttpMethod.PUT, ATTENDANCE_SESSIONS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_SESSIONS))
                        .requestMatchers(HttpMethod.DELETE, ATTENDANCE_SESSIONS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_SESSIONS))
                        .requestMatchers(HttpMethod.POST, ATTENDANCE_RECORDS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_RECORDS))
                        .requestMatchers(HttpMethod.PUT, ATTENDANCE_RECORDS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_RECORDS))
                        .requestMatchers(HttpMethod.DELETE, ATTENDANCE_RECORDS)
                        .hasAnyRole(writers(WriteArea.ATTENDANCE_RECORDS))
                        .requestMatchers(HttpMethod.POST, RESULTS)
                        .hasAnyRole(writers(WriteArea.RESULTS))
                        .requestMatchers(HttpMethod.PUT, RESULTS)
                        .hasAnyRole(writers(WriteArea.RESULTS))
                        .requestMatchers(HttpMethod.DELETE, RESULTS)
                        .hasAnyRole(writers(WriteArea.RESULTS))
                        // No catch-all "signed in may write": a new resource must be placed in a column
                        // of this matrix, and until it is, its writes are refused.
                        .requestMatchers(HttpMethod.POST, "/api/**").denyAll()
                        .requestMatchers(HttpMethod.PUT, "/api/**").denyAll()
                        .requestMatchers(HttpMethod.PATCH, "/api/**").denyAll()
                        .requestMatchers(HttpMethod.DELETE, "/api/**").denyAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .addFilterAfter(revokedSessionFilter, SecurityContextHolderFilter.class);
        return http.build();
    }

    /**
     * The one CSRF token store: the cookie {@code XSRF-TOKEN} (readable by the SPA, hence not HttpOnly)
     * shared by the filter chain and {@code AuthController#csrf}.
     */
    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return CookieCsrfTokenRepository.withHttpOnlyFalse();
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration)
            throws Exception {
        return configuration.getAuthenticationManager();
    }

    /** Tracks live sessions so a soft delete or a role change can end them straight away. */
    @Bean
    SessionRegistry sessionRegistry() {
        return new SessionRegistryImpl();
    }

    /**
     * Login rotates the session id (fixation) and registers it. {@code AuthController} applies this by
     * hand because the login happens in a controller, not in a Spring Security filter.
     */
    @Bean
    SessionAuthenticationStrategy sessionAuthenticationStrategy(SessionRegistry sessionRegistry) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new RegisterSessionAuthenticationStrategy(sessionRegistry)));
    }

    /** Keeps {@link SessionRegistry} in step with the container (required for expiry to work). */
    @Bean
    HttpSessionEventPublisher httpSessionEventPublisher() {
        return new HttpSessionEventPublisher();
    }

    /**
     * {@link RevokedSessionFilter} belongs inside the security chain; without this the servlet container
     * would also register it as a plain {@code @Component} filter and run it twice.
     */
    @Bean
    FilterRegistrationBean<RevokedSessionFilter> revokedSessionFilterRegistration(
            RevokedSessionFilter revokedSessionFilter) {
        FilterRegistrationBean<RevokedSessionFilter> registration =
                new FilterRegistrationBean<>(revokedSessionFilter);
        registration.setEnabled(false);
        return registration;
    }
}
