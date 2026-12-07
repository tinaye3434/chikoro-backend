package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.RoleRequest;
import com.schoolmanagementsystem.entity.Role;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.RoleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class RoleService extends BaseCrudService<Role, ResourceResponse> {
    private final RoleRepository roleRepository;

    public RoleService(RoleRepository roleRepository) {
        super(roleRepository, "Role");
        this.roleRepository = roleRepository;
    }

    @Transactional
    public ResourceResponse create(RoleRequest request) {
        String name = normalizedText(request.name());
        ensureNameAvailable(name, null);
        return save(new Role(), name);
    }

    @Transactional
    public ResourceResponse update(Long id, RoleRequest request) {
        Role role = requireActive(id);
        String name = normalizedText(request.name());
        ensureNameAvailable(name, role);
        return save(role, name);
    }

    private void ensureNameAvailable(String name, Role current) {
        if ((current == null || !current.getName().equalsIgnoreCase(name))
                && roleRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Role name already exists");
        }
    }

    private ResourceResponse save(Role role, String name) {
        role.setName(name);
        return toResponse(roleRepository.save(role));
    }

    @Override
    protected ResourceResponse toResponse(Role role) {
        return EntityMapper.map(role);
    }
}
