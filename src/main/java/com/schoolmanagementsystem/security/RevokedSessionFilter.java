package com.schoolmanagementsystem.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.springframework.security.authentication.CredentialsExpiredException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Rejects a session that {@link SessionRevoker} has expired: the session is invalidated and the request
 * answered with the same {@code 401} envelope as an anonymous one. Sessions that were never registered
 * (a stateless test principal, for example) are left alone.
 */
@Component
public class RevokedSessionFilter extends OncePerRequestFilter {
    private final SessionRegistry sessionRegistry;
    private final RestAuthenticationEntryPoint entryPoint;

    public RevokedSessionFilter(
            SessionRegistry sessionRegistry,
            RestAuthenticationEntryPoint entryPoint) {
        this.sessionRegistry = sessionRegistry;
        this.entryPoint = entryPoint;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        HttpSession session = request.getSession(false);
        if (session == null) {
            filterChain.doFilter(request, response);
            return;
        }
        SessionInformation information = sessionRegistry.getSessionInformation(session.getId());
        if (information == null || !information.isExpired()) {
            filterChain.doFilter(request, response);
            return;
        }
        SecurityContextHolder.clearContext();
        session.invalidate();
        entryPoint.commence(
                request, response, new CredentialsExpiredException("Session has been revoked"));
    }
}
