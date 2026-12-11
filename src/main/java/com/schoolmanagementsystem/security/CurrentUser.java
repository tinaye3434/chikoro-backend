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
 * it deliberately carries no lazy JPA state - the scope of a login (decisions D12 and D16) is flattened
 * to ids and labels, which is all a controller or the SPA ever needs.
 *
 * <p>{@code studentId} and {@code lecturerId} are the person rows behind the account: a student, a class
 * representative and a lecturer each have one, and the self-service screens are filtered by them.
 * {@code classRepOf} lists the class years this account represents (D17) - empty for everyone else.
 *
 * <p>The serial form changed in D16 (three components), hence {@code serialVersionUID = 3L}: a session
 * written by the previous build fails to deserialize and the browser is asked to sign in again, which is
 * a better answer than a principal with a {@code null} class-year list.
 */
public record CurrentUser(
        Long id,
        String username,
        String password,
        RoleEnum role,
        Long zoneId,
        String zoneName,
        Long schoolId,
        String schoolName,
        Long studentId,
        Long lecturerId,
        List<ClassYear> classRepOf)
        implements UserDetails, Serializable {

    @Serial
    private static final long serialVersionUID = 3L;

    /** A class year this account represents; only the label is needed, and only by the SPA. */
    public record ClassYear(Long id, String label) implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
    }

    /**
     * A copy that drops the BCrypt hash. The hash is only needed while the password is being checked;
     * what gets stored in the session (and therefore serialised by the container) must not carry it.
     */
    public CurrentUser withoutPassword() {
        return new CurrentUser(id, username, null, role, zoneId, zoneName, schoolId, schoolName,
                studentId, lecturerId, classRepOf);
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