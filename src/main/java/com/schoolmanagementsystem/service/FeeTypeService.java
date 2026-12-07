package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.FeeTypeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.FeeType;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.FeeTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.normalizedCode;
import static com.schoolmanagementsystem.service.DomainSupport.normalizedText;

@Service
public class FeeTypeService extends BaseCrudService<FeeType, ResourceResponse> {
    private final FeeTypeRepository feeTypeRepository;

    public FeeTypeService(FeeTypeRepository feeTypeRepository) {
        super(feeTypeRepository, "Fee type");
        this.feeTypeRepository = feeTypeRepository;
    }

    @Transactional
    public ResourceResponse create(FeeTypeRequest request) {
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, null);
        return save(new FeeType(), request, code);
    }

    @Transactional
    public ResourceResponse update(Long id, FeeTypeRequest request) {
        FeeType feeType = requireActive(id);
        String code = normalizedCode(request.code());
        ensureCodeAvailable(code, feeType);
        return save(feeType, request, code);
    }

    private void ensureCodeAvailable(String code, FeeType current) {
        if ((current == null || !current.getCode().equalsIgnoreCase(code))
                && feeTypeRepository.existsByCodeIgnoreCase(code)) {
            throw new ConflictException("Fee type code already exists");
        }
    }

    private ResourceResponse save(FeeType feeType, FeeTypeRequest request, String code) {
        feeType.setCode(code);
        feeType.setName(normalizedText(request.name()));
        return toResponse(feeTypeRepository.save(feeType));
    }

    @Override
    protected ResourceResponse toResponse(FeeType feeType) {
        return EntityMapper.map(feeType);
    }
}
