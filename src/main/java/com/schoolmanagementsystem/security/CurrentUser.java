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
 * <p>{@code studentId} and {@code staffId} are the person rows behind the account: a student, a class
 * representative and a member of staff each have one, and the self-service screens are filtered by them.
 * {@code classRepOf} lists the classes this account represents (D17) - empty for everyone else.
 *
 * <p>The serial form changed in D20 ({@code lecturerId} became {@code staffId}), hence
 * {@code serialVersionUID = 4L}, and again in D24 ({@code ClassYear} became {@code RepresentedClass}
 * when class academic years were dropped), hence {@code 5L}: a session written by the previous build
 * fails to deserialize and the browser is asked to sign in again, which is a better answer than a
 * principal that lost its person.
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
        Long staffId,
        List<RepresentedClass> classRepOf)
        implements UserDetails, Serializable {

    @Serial
    private static final long serialVersionUID = 6L;

    /**
     * A class this account represents (D24: the id is the class id and the label carries the academic year,
     * because one class can be represented in more than one year); only the label is needed, and only by
     * the SPA.
     */
    public record RepresentedClass(
            Long placementId,
            Long classId,
            String className,
            Long termId,
            String termName) implements Serializable {
        @Serial
        private static final long serialVersionUID = 1L;
    }

    /**
     * A copy that drops the BCrypt hash. The hash is only needed while the password is being checked;
     * what gets stored in the session (and therefore serialised by the container) must not carry it.
     */
    public CurrentUser withoutPassword() {
        return new CurrentUser(id, username, null, role, zoneId, zoneName, schoolId, schoolName,
                studentId, staffId, classRepOf);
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
