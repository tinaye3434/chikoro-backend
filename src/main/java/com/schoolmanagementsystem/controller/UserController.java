package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.dto.PasswordResetRequest;
import com.schoolmanagementsystem.service.UserService;
import jakarta.validation.Valid;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController extends BaseCrudController<User, UserRequest, ResourceResponse> {
    private final UserService userService;

    public UserController(UserService userService) {
        super(userService);
        this.userService = userService;
    }

    @Override protected ResourceResponse createResource(UserRequest request) { return userService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, UserRequest request) { return userService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("username"); }

    /** Admin-friendly password reset that does not require re-sending the username or role. */
    @PostMapping("/{id}/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@PathVariable Long id, @Valid @RequestBody PasswordResetRequest request) {
        userService.resetPassword(id, request.password());
    }
}
