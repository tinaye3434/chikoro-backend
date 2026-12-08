package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.enums.RoleEnum;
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
 * Session-cookie authentication for the SPA (decision D8):
 * <ul>
 *   <li>{@code POST /api/auth/login} authenticates against {@link AppUserDetailsService} and stores the
 *       principal in the {@code SCHOOLSESSION} session — the browser never sees a password or a token.</li>
 *   <li>Unsafe methods need the {@code X-XSRF-TOKEN} header echoing the {@code XSRF-TOKEN} cookie.</li>
 *   <li>Reads are open to any signed-in user, writes and the user/role resources are {@code ADMIN}
 *       only. Row-level scoping (a lecturer sees their own classes) is T1c.</li>
 * </ul>
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    private static final String ADMIN = RoleEnum.ADMIN.name();
    private static final String[] PUBLIC = {
        "/api/auth/login",
        "/api/auth/csrf",
        "/v3/api-docs/**",
        "/swagger-ui/**",
        "/swagger-ui.html",
        "/error"
    };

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
                        // signed-in role may call them (the POST rule below would demand ADMIN).
                        .requestMatchers("/api/auth/me", "/api/auth/logout").authenticated()
                        .requestMatchers("/api/users/**", "/api/roles/**").hasRole(ADMIN)
                        .requestMatchers(HttpMethod.POST, "/api/**").hasRole(ADMIN)
                        .requestMatchers(HttpMethod.PUT, "/api/**").hasRole(ADMIN)
                        .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole(ADMIN)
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
