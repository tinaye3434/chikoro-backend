package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.enums.RoleEnum;
import java.io.Serial;
import java.io.Serializable;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * The authenticated principal. Stored in the servlet session, so it must stay {@link Serializable};
 * it deliberately carries no lazy JPA state.
 */
public record CurrentUser(Long id, String username, String password, RoleEnum role)
        implements UserDetails, Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * A copy that drops the BCrypt hash. The hash is only needed while the password is being checked;
     * what gets stored in the session (and therefore serialised by the container) must not carry it.
     */
    public CurrentUser withoutPassword() {
        return new CurrentUser(id, username, null, role);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.authority()));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
