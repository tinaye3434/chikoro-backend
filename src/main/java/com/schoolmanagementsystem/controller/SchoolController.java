package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.service.SchoolService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/schools")
public class SchoolController extends BaseCrudController<School, SchoolRequest, ResourceResponse> {
    private final SchoolService schoolService;

    public SchoolController(SchoolService schoolService) {
        super(schoolService);
        this.schoolService = schoolService;
    }

    @Override protected ResourceResponse createResource(SchoolRequest request) { return schoolService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, SchoolRequest request) { return schoolService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("name", "status"); }
}
