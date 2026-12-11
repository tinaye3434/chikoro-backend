package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.enums.RoleEnum;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Reads the {@link CurrentUser} of the request that is being served, for the few services that have to
 * know <em>who</em> is writing (delegated provisioning, D14) rather than only <em>what</em>
 * ({@code SecurityConfig}). Empty when there is no session — which in production the filter chain has
 * already refused, and which lets a test call a service directly.
 */
public final class CurrentUsers {
    private static final String PREFIX = "ROLE_";

    private CurrentUsers() {}

    public static Optional<CurrentUser> principal() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof CurrentUser user)) {
            return Optional.empty();
        }
        return Optional.of(user);
    }

    /**
     * The role of the caller, from the session principal or — for a test principal that is only a set
     * of authorities — from the authorities themselves. Empty for an anonymous request.
     */
    public static Optional<RoleEnum> role() {
        return principal().map(CurrentUser::role).or(() -> {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null || authentication.getAuthorities() == null) {
                return Optional.empty();
            }
            return authentication.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .filter(authority -> authority != null && authority.startsWith(PREFIX))
                    .map(authority -> RoleEnum.find(authority.substring(PREFIX.length())))
                    .flatMap(Optional::stream)
                    .findFirst();
        });
    }
}
