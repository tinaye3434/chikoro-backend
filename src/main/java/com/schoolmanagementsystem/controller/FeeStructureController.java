package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.FeeStructureRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.FeeStructure;
import com.schoolmanagementsystem.service.FeeStructureService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/fee-structures")
public class FeeStructureController
        extends BaseCrudController<FeeStructure, FeeStructureRequest, ResourceResponse> {
    private final FeeStructureService feeStructureService;
    private record Filter(Long schoolId) {}

    public FeeStructureController(FeeStructureService feeStructureService) {
        super(feeStructureService);
        this.feeStructureService = feeStructureService;
    }

    @Override protected ResourceResponse createResource(FeeStructureRequest request) { return feeStructureService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, FeeStructureRequest request) { return feeStructureService.update(id, request); }
    @Override protected Specification<FeeStructure> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId());
        return Specifications.equal("school.id", filter.schoolId());
    }
    @Override protected Set<String> sortableFields() { return sortableFields("amount", "currency"); }
}
