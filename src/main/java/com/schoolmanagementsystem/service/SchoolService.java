package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.entity.Zone;
import com.schoolmanagementsystem.enums.RoleEnum;
import com.schoolmanagementsystem.repository.SchoolRepository;
import com.schoolmanagementsystem.repository.ZoneRepository;
import com.schoolmanagementsystem.security.CurrentUsers;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;
import static com.schoolmanagementsystem.service.DomainSupport.require;
import static com.schoolmanagementsystem.service.DomainSupport.statusOrDefault;

@Service
public class SchoolService extends BaseCrudService<School, ResourceResponse> {
    private final SchoolRepository schoolRepository;
    private final ZoneRepository zoneRepository;

    public SchoolService(SchoolRepository schoolRepository, ZoneRepository zoneRepository) {
        super(schoolRepository, "School");
        this.schoolRepository = schoolRepository;
        this.zoneRepository = zoneRepository;
    }

    @Transactional
    public ResourceResponse create(SchoolRequest request) {
        return save(new School(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, SchoolRequest request) {
        return save(requireActive(id), request);
    }

    /**
     * Puts a school in a zone (decision D21): the one write the national office and the zonal office
     * share. The zone is resolved first, active-only, so an unknown or soft-deleted zone is a 404;
     * assigning the zone a school already has is a harmless no-op that still answers the row.
     */
    @Transactional
    public ResourceResponse assignZone(Long zoneId, Long schoolId) {
        Zone zone = require(zoneRepository, zoneId, "Zone");
        School school = requireActive(schoolId);
        school.setZone(zone);
        return toResponse(schoolRepository.save(school));
    }

    private ResourceResponse save(School school, SchoolRequest request) {
        school.setName(normalizedText(request.name()));
        school.setEmail(request.email() == null ? null : normalizedEmail(request.email()));
        school.setPhoneNumber(request.phoneNumber());
        school.setAddress(request.address());
        school.setStatus(statusOrDefault(request.status(), school.getStatus()));
        school.setZone(resolveZone(request.zoneId(), school.getZone()));
        return toResponse(schoolRepository.save(school));
    }

    /**
     * A zonal administrator cannot create a school outside its own zone, so the caller's zone wins over
     * an omitted body field; only the national office names a zone explicitly. An edited school keeps
     * whatever zone it had when the request says nothing (rows from before V2 have none yet).
     */
    private Zone resolveZone(Long requestedZoneId, Zone current) {
        if (requestedZoneId != null) {
            return require(zoneRepository, requestedZoneId, "Zone");
        }
        return CurrentUsers.principal()
                .filter(caller -> caller.role() == RoleEnum.ZONAL_ADMIN && caller.zoneId() != null)
                .map(caller -> require(zoneRepository, caller.zoneId(), "Zone"))
                .orElse(current);
    }

    @Override
    protected ResourceResponse toResponse(School school) {
        return EntityMapper.map(school);
    }
}
