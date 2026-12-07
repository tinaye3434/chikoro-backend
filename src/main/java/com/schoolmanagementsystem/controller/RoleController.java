package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.RoleRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.service.RoleService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/roles")
public class RoleController extends BaseCrudController<Role, RoleRequest, ResourceResponse> {
    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        super(roleService);
        this.roleService = roleService;
    }

    @Override protected ResourceResponse createResource(RoleRequest request) { return roleService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, RoleRequest request) { return roleService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("name"); }
}
