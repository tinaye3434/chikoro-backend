package com.schoolmanagementsystem.service;

import com.schoolmanagementsystem.dto.EntityMapper;
import com.schoolmanagementsystem.dto.FeeStructureRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.FeeStructure;
import com.schoolmanagementsystem.exception.ConflictException;
import com.schoolmanagementsystem.repository.FeeStructureRepository;
import com.schoolmanagementsystem.repository.FeeTypeRepository;
import com.schoolmanagementsystem.repository.SchoolRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.schoolmanagementsystem.service.DomainSupport.require;

@Service
public class FeeStructureService extends BaseCrudService<FeeStructure, ResourceResponse> {
    private final FeeStructureRepository feeStructureRepository;
    private final SchoolRepository schoolRepository;
    private final FeeTypeRepository feeTypeRepository;

    public FeeStructureService(
            FeeStructureRepository feeStructureRepository,
            SchoolRepository schoolRepository,
            FeeTypeRepository feeTypeRepository) {
        super(feeStructureRepository, "Fee structure");
        this.feeStructureRepository = feeStructureRepository;
        this.schoolRepository = schoolRepository;
        this.feeTypeRepository = feeTypeRepository;
    }

    @Transactional
    public ResourceResponse create(FeeStructureRequest request) {
        ensureStructureAvailable(request, null);
        return save(new FeeStructure(), request);
    }

    @Transactional
    public ResourceResponse update(Long id, FeeStructureRequest request) {
        FeeStructure feeStructure = requireActive(id);
        ensureStructureAvailable(request, feeStructure);
        return save(feeStructure, request);
    }

    private void ensureStructureAvailable(
            FeeStructureRequest request, FeeStructure current) {
        boolean changed = current == null
                || !current.getSchool().getId().equals(request.schoolId())
                || !current.getFeeType().getId().equals(request.feeTypeId())
                || current.getCurrency() != request.currency();
        if (changed
                && feeStructureRepository.existsBySchoolIdAndFeeTypeIdAndCurrency(
                        request.schoolId(), request.feeTypeId(), request.currency())) {
            throw new ConflictException("Fee structure already exists");
        }
    }

    private ResourceResponse save(FeeStructure feeStructure, FeeStructureRequest request) {
        feeStructure.setSchool(require(schoolRepository, request.schoolId(), "School"));
        feeStructure.setFeeType(require(feeTypeRepository, request.feeTypeId(), "Fee type"));
        feeStructure.setAmount(request.amount());
        feeStructure.setCurrency(request.currency());
        return toResponse(feeStructureRepository.save(feeStructure));
    }

    @Override
    protected ResourceResponse toResponse(FeeStructure feeStructure) {
        return EntityMapper.map(feeStructure);
    }
}
