package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.exception.BusinessValidationException;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.RoleRepository;
import com.schoolmanagementsystem.repository.UserRepository;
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

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {
        super(userRepository, "User");
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public ResourceResponse create(UserRequest request) {
        if (request.password() == null || request.password().isBlank()) {
            throw new BusinessValidationException("Password is required");
        }
        String username = normalizedText(request.username());
        ensureUsernameAvailable(username, null);
        return save(new User(), request, username, true);
    }

    @Transactional
    public ResourceResponse update(Long id, UserRequest request) {
        User user = requireActive(id);
        String username = normalizedText(request.username());
        ensureUsernameAvailable(username, user);
        return save(user, request, username, false);
    }

    private void ensureUsernameAvailable(String username, User current) {
        if ((current == null || !current.getUsername().equalsIgnoreCase(username))
                && userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ConflictException("Username already exists");
        }
    }

    private ResourceResponse save(User user, UserRequest request, String username, boolean creating) {
        user.setUsername(username);
        if (creating || request.password() != null) {
            user.setPassword(passwordEncoder.encode(request.password()));
        }
        user.setRole(require(roleRepository, request.roleId(), "Role"));
        return toResponse(userRepository.save(user));
    }

    @Override
    protected ResourceResponse toResponse(User user) {
        return EntityMapper.map(user);
    }
}
