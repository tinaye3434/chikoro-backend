package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.AuthUserResponse;
import com.schoolmanagementsystem.dto.LoginRequest;
import com.schoolmanagementsystem.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Sign-in, sign-out and "who am I" for the SPA.
 *
 * <p>These are the only endpoints that are not {@code ResourceResponse}s: they describe the session
 * itself, not a resource. Login is deliberately handled here rather than by Spring Security's form
 * login, because the browser expects JSON, not a redirect.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final SessionAuthenticationStrategy sessionAuthenticationStrategy;
    private final CsrfTokenRepository csrfTokenRepository;
    private final SecurityContextRepository securityContextRepository =
            new HttpSessionSecurityContextRepository();
    private final SecurityContextLogoutHandler logoutHandler = new SecurityContextLogoutHandler();

    public AuthController(
            AuthenticationManager authenticationManager,
            SessionAuthenticationStrategy sessionAuthenticationStrategy,
            CsrfTokenRepository csrfTokenRepository) {
        this.authenticationManager = authenticationManager;
        this.sessionAuthenticationStrategy = sessionAuthenticationStrategy;
        this.csrfTokenRepository = csrfTokenRepository;
    }

    @PostMapping("/login")
    public AuthUserResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        request.username().trim(), request.password()));
        CurrentUser principal = (CurrentUser) authentication.getPrincipal();
        // The hash was only needed to check the password: what goes into the session must not carry it.
        Authentication sessionAuthentication = UsernamePasswordAuthenticationToken.authenticated(
                principal.withoutPassword(), null, principal.getAuthorities());
        // Rotate the session id (fixation) and register it, exactly as the filter-based login would.
        sessionAuthenticationStrategy.onAuthentication(
                sessionAuthentication, httpRequest, httpResponse);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(sessionAuthentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, httpRequest, httpResponse);
        return AuthUserResponse.from(principal);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        logoutHandler.logout(
                httpRequest, httpResponse, SecurityContextHolder.getContext().getAuthentication());
    }

    /** The SPA's session probe: {@code 200} when signed in, {@code 401} when not. */
    @GetMapping("/me")
    public AuthUserResponse me(@AuthenticationPrincipal CurrentUser currentUser) {
        return AuthUserResponse.from(currentUser);
    }

    /**
     * Hands the SPA its CSRF token. The filter chain already put a deferred token on the request and
     * persisting it *is* what writes the {@code XSRF-TOKEN} cookie, so this endpoint only has to resolve
     * it: generating a second token here would emit a duplicate {@code Set-Cookie} header, and the
     * browser would keep whichever arrived last while the SPA echoed the other.
     */
    @GetMapping("/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void csrf(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        CsrfToken token = (CsrfToken) httpRequest.getAttribute(CsrfToken.class.getName());
        if (token != null) {
            token.getToken();
            return;
        }
        CsrfToken saved = csrfTokenRepository.loadToken(httpRequest);
        if (saved == null) {
            saved = csrfTokenRepository.generateToken(httpRequest);
        }
        csrfTokenRepository.saveToken(saved, httpRequest, httpResponse);
    }
}
