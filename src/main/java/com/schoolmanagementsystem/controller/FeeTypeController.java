package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.FeeTypeRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.FeeType;
import com.schoolmanagementsystem.service.FeeTypeService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/fee-types")
public class FeeTypeController
        extends BaseCrudController<FeeType, FeeTypeRequest, ResourceResponse> {
    private final FeeTypeService feeTypeService;

    public FeeTypeController(FeeTypeService feeTypeService) {
        super(feeTypeService);
        this.feeTypeService = feeTypeService;
    }

    @Override protected ResourceResponse createResource(FeeTypeRequest request) { return feeTypeService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, FeeTypeRequest request) { return feeTypeService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("code", "name"); }
}
