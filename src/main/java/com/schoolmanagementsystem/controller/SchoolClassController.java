package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolClassRequest;
import com.schoolmanagementsystem.entity.SchoolClass;
import com.schoolmanagementsystem.service.SchoolClassService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/school-classes")
public class SchoolClassController
        extends BaseCrudController<SchoolClass, SchoolClassRequest, ResourceResponse> {
    private final SchoolClassService schoolClassService;
    private record Filter(Long schoolId) {}

    public SchoolClassController(SchoolClassService schoolClassService) {
        super(schoolClassService);
        this.schoolClassService = schoolClassService;
    }

    @Override protected ResourceResponse createResource(SchoolClassRequest request) { return schoolClassService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, SchoolClassRequest request) { return schoolClassService.update(id, request); }
    @Override protected Specification<SchoolClass> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId());
        return Specifications.equal("school.id", filter.schoolId());
    }
    @Override protected Set<String> sortableFields() { return sortableFields("name"); }
}
