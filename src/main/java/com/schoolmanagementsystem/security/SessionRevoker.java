package com.schoolmanagementsystem.security;

import org.springframework.security.core.session.SessionInformation;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

/**
 * Marks every live session of a user as expired. {@link RevokedSessionFilter} turns that into a
 * {@code 401} on the user's next request, so a soft-deleted account or a role change takes effect
 * immediately instead of when the session happens to time out.
 */
@Component
public class SessionRevoker {
    private final SessionRegistry sessionRegistry;

    public SessionRevoker(SessionRegistry sessionRegistry) {
        this.sessionRegistry = sessionRegistry;
    }

    public void revoke(String username) {
        if (username == null || username.isBlank()) {
            return;
        }
        for (Object principal : sessionRegistry.getAllPrincipals()) {
            String name = usernameOf(principal);
            if (name == null || !name.equalsIgnoreCase(username.trim())) {
                continue;
            }
            for (SessionInformation session : sessionRegistry.getAllSessions(principal, false)) {
                session.expireNow();
            }
        }
    }

    private static String usernameOf(Object principal) {
        if (principal instanceof CurrentUser currentUser) {
            return currentUser.getUsername();
        }
        if (principal instanceof UserDetails userDetails) {
            return userDetails.getUsername();
        }
        return principal instanceof String name ? name : null;
    }
}
