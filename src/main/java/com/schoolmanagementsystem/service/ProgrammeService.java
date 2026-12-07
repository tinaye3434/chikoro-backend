package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.ProgrammeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Programme;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.ProgrammeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedCode;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class ProgrammeService extends BaseCrudService<Programme, ResourceResponse> {
    private final ProgrammeRepository programmeRepository;

    public ProgrammeService(ProgrammeRepository programmeRepository) {
        super(programmeRepository, "Programme");
        this.programmeRepository = programmeRepository;
    }

    @Transactional
    public ResourceResponse create(ProgrammeRequest request) {
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, null);
        return save(new Programme(), request, code);
    }

    @Transactional
    public ResourceResponse update(Long id, ProgrammeRequest request) {
        Programme programme = requireActive(id);
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, programme);
        return save(programme, request, code);
    }

    private void ensureCodeAvailable(String code, Programme current) {
        if ((current == null || !current.getCode().equalsIgnoreCase(code))
                && programmeRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("Programme code already exists");
        }
    }

    private ResourceResponse save(Programme programme, ProgrammeRequest request, String code) {
        programme.setCode(code);
        programme.setName(normalizedText(request.name()));
        programme.setDurationYears(request.durationYears());
        return toResponse(programmeRepository.save(programme));
    }

    @Override
    protected ResourceResponse toResponse(Programme programme) {
        return EntityMapper.map(programme);
    }
}
