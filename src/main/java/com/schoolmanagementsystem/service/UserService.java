package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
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
    private final PasswordEncoder passwordEncoder;
    private final SessionRevoker sessionRevoker;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            SessionRevoker sessionRevoker) {
        super(userRepository, "User");
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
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
        user.setRole(require(roleRepository, request.roleId(), "Role"));
        return toResponse(userRepository.save(user));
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
