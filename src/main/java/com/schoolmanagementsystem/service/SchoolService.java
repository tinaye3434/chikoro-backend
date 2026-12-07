package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.repository.SchoolRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedEmail;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class SchoolService extends BaseCrudService<School, ResourceResponse> {
    private final SchoolRepository schoolRepository;

    public SchoolService(SchoolRepository schoolRepository) {
        super(schoolRepository, "School");
        this.schoolRepository = schoolRepository;
    }

    @Transactional
    public ResourceResponse create(SchoolRequest request) {
        return save(new School(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, SchoolRequest request) {
        return save(requireActive(id), request);
    }

    private ResourceResponse save(School school, SchoolRequest request) {
        school.setName(normalizedText(request.name()));
        school.setEmail(request.email() == null ? null : normalizedEmail(request.email()));
        school.setPhoneNumber(request.phoneNumber());
        school.setAddress(request.address());
        school.setStatus(request.status());
        return toResponse(schoolRepository.save(school));
    }

    @Override
    protected ResourceResponse toResponse(School school) {
        return EntityMapper.map(school);
    }
}
