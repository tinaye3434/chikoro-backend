package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.exception.ForbiddenException;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.UserRepository;
import com.schoolmanagementsystem.repository.ZoneRepository;
import com.schoolmanagementsystem.security.CurrentUsers;
import com.schoolmanagementsystem.security.SessionRevoker;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class UserService extends BaseCrudService<User, ResourceResponse> {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ZoneRepository zoneRepository;
    private final SchoolRepository schoolRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionRevoker sessionRevoker;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ZoneRepository zoneRepository,
            SchoolRepository schoolRepository,
            PasswordEncoder passwordEncoder,
            SessionRevoker sessionRevoker) {
        super(userRepository, "User");
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.zoneRepository = zoneRepository;
        this.schoolRepository = schoolRepository;
        this.passwordEncoder = passwordEncoder;
        this.sessionRevoker = sessionRevoker;
    }

    @Transactional
    public ResourceResponse create(UserRequest request) {
        if (!hasPassword(request)) {
            throw new BusinessValidationException("Password is required");
        }
        String username = normalizedText(request.username());
        ensureUsernameAvailable(username, null);
        return save(new User(), request, username, true);
    }

    @Transactional
    public ResourceResponse update(Long id, UserRequest request) {
        User user = requireActive(id);
        String previousUsername = user.getUsername();
        String username = normalizedText(request.username());
        ensureUsernameAvailable(username, user);
        boolean credentialsChanged =
                !user.getRole().getId().equals(request.roleId()) || hasPassword(request);
        ResourceResponse response = save(user, request, username, false);
        if (credentialsChanged) {
            // A live session must not keep the old role or a reset password until it times out.
            sessionRevoker.revoke(previousUsername);
            sessionRevoker.revoke(username);
        }
        return response;
    }

    /** Administrator-driven reset; the target's sessions end immediately. */
    @Transactional
    public void resetPassword(Long id, String password) {
        User user = requireActive(id);
        user.setPassword(passwordEncoder.encode(password));
        userRepository.save(user);
        sessionRevoker.revoke(user.getUsername());
    }

    @Override
    @Transactional
    public void delete(Long id) {
        User user = requireActive(id);
        String username = user.getUsername();
        super.delete(id);
        sessionRevoker.revoke(username);
    }

    private void ensureUsernameAvailable(String username, User current) {
        if ((current == null || !current.getUsername().equalsIgnoreCase(username))
                && userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Username already exists");
        }
    }

    private ResourceResponse save(User user, UserRequest request, String username, boolean creating) {
        user.setUsername(username);
        if (creating || hasPassword(request)) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        Role role = require(roleRepository, request.roleId(), "Role");
        RoleEnum roleName = RoleEnum.find(role.getName())
                .orElseThrow(() -> new BusinessValidationException(
                        "Role must be one of " + RoleEnum.allowed()));
        ensureMayProvision(roleName);
        user.setRole(role);
        applyScope(user, roleName, request);
        return toResponse(userRepository.save(user));
    }

    /**
     * Delegated provisioning (decision D14). In production the filter chain has already refused an
     * anonymous caller, so an empty principal here means a direct service call (a test, the importer's
     * own transaction) which keeps no caller to compare against.
     */
    private void ensureMayProvision(RoleEnum target) {
        CurrentUsers.role().ifPresent(caller -> {
            if (!caller.canProvision(target)) {
                throw new ForbiddenException(
                        "A " + caller.name() + " cannot create or edit a " + target.name());
            }
        });
    }

    /**
     * A login belongs to one office and no other (decision D12): national has no zone and no school, a
     * zonal office has a zone but no school, and everyone below belongs to a school. Omitted fields keep
     * whatever the account already had, so an edit only has to send what it changes.
     */
    private void applyScope(User user, RoleEnum role, UserRequest request) {
        switch (role.office()) {
            case SYSTEM -> {
                if (request.zoneId() != null || request.schoolId() != null) {
                    throw new BusinessValidationException(
                            "A system account cannot belong to a zone or a school");
                }
                user.setZone(null);
                user.setSchool(null);
            }
            case NATIONAL -> {
                if (request.zoneId() != null || request.schoolId() != null) {
                    throw new BusinessValidationException(
                            "A national account cannot belong to a zone or a school");
                }
                user.setZone(null);
                user.setSchool(null);
            }
            case ZONAL -> {
                if (request.schoolId() != null) {
                    throw new BusinessValidationException(
                            "A zonal account belongs to a zone, not to a school");
                }
                if (request.zoneId() != null) {
                    user.setZone(require(zoneRepository, request.zoneId(), "Zone"));
                }
                user.setSchool(null);
            }
            case SCHOOL -> {
                if (request.schoolId() != null) {
                    user.setSchool(require(schoolRepository, request.schoolId(), "School"));
                }
                user.setZone(null);
            }
        }
    }

    /** An omitted (or blank) password on update means "leave the current one alone". */
    private static boolean hasPassword(UserRequest request) {
        return request.password() != null && !request.password().isBlank();
    }

    @Override
    protected ResourceResponse toResponse(User user) {
        return EntityMapper.map(user);
    }
}
