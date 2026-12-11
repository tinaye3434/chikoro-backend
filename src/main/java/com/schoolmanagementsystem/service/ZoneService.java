package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.ZoneRequest;
import com.schoolmanagementsystem.entity.Zone;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ZoneRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.statusOrDefault;

@Service
public class ZoneService extends BaseCrudService<Zone, ResourceResponse> {
    private final ZoneRepository zoneRepository;

    public ZoneService(ZoneRepository zoneRepository) {
        super(zoneRepository, "Zone");
        this.zoneRepository = zoneRepository;
    }

    @Transactional
    public ResourceResponse create(ZoneRequest request) {
        String name = normalizedText(request.name());
        ensureNameAvailable(name, null);
        return save(new Zone(), request, name);
    }

    @Transactional
    public ResourceResponse update(Long id, ZoneRequest request) {
        Zone zone = requireActive(id);
        String name = normalizedText(request.name());
        ensureNameAvailable(name, zone);
        return save(zone, request, name);
    }

    private void ensureNameAvailable(String name, Zone current) {
        if ((current == null || !current.getName().equalsIgnoreCase(name))
                && zoneRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Zone name already exists");
        }
    }

    private ResourceResponse save(Zone zone, ZoneRequest request, String name) {
        zone.setName(name);
        zone.setEmail(request.email() == null ? null : normalizedEmail(request.email()));
        zone.setPhoneNumber(request.phoneNumber());
        zone.setAddress(request.address());
        zone.setStatus(statusOrDefault(request.status(), zone.getStatus()));
        return toResponse(zoneRepository.save(zone));
    }

    @Override
    protected ResourceResponse toResponse(Zone zone) {
        return EntityMapper.map(zone);
    }
}
