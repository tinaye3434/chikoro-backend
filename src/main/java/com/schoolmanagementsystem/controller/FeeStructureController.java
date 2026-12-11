package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.FeeStructureRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.FeeStructure;
import com.schoolmanagementsystem.service.FeeStructureService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The national price list (decision D13): a structure is `(feeType, currency)`, so there is no
 * `schoolId` column and `?schoolId=` is not a filter here.
 */
@RestController
@RequestMapping("/api/fee-structures")
public class FeeStructureController
        extends BaseCrudController<FeeStructure, FeeStructureRequest, ResourceResponse> {
    private final FeeStructureService feeStructureService;

    public FeeStructureController(FeeStructureService feeStructureService) {
        super(feeStructureService);
        this.feeStructureService = feeStructureService;
    }

    @Override protected ResourceResponse createResource(FeeStructureRequest request) { return feeStructureService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, FeeStructureRequest request) { return feeStructureService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("amount", "currency"); }
}
