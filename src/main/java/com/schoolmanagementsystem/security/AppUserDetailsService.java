package com.schoolmanagementsystem.security;

import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Loads a user for authentication. Every rejection path raises the same
 * {@link UsernameNotFoundException}, which Spring Security hides as a generic bad-credentials
 * failure, so the API never reveals whether a username exists.
 */
@Service
public class AppUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;

    public AppUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        if (username == null || username.isBlank()) {
            throw invalidCredentials();
        }
        User user = userRepository.findByUsernameIgnoreCase(username.trim())
                .filter(User::isActive)
                .orElseThrow(AppUserDetailsService::invalidCredentials);
        RoleEnum role = RoleEnum.find(user.getRole().getName())
                .orElseThrow(AppUserDetailsService::invalidCredentials);
        return new CurrentUser(user.getId(), user.getUsername(), user.getPassword(), role);
    }

    private static UsernameNotFoundException invalidCredentials() {
        return new UsernameNotFoundException("Invalid username or password");
    }
}
