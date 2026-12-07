package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.UserRequest;
import com.schoolmanagementsystem.entity.User;
import com.schoolmanagementsystem.service.UserService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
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
}
