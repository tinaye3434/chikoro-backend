package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.SchoolRequest;
import com.schoolmanagementsystem.entity.School;
import com.schoolmanagementsystem.service.SchoolService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The schools (decision D12). {@code ?zoneId=} narrows the list to the schools of one zone, which is
 * what the "Schools in this zone" dialog of {@code /academics/zones} reads (D21).
 */
@RestController
@RequestMapping("/api/schools")
public class SchoolController extends BaseCrudController<School, SchoolRequest, ResourceResponse> {
    private final SchoolService schoolService;
    private record Filter(Long zoneId) {}

    public SchoolController(SchoolService schoolService) {
        super(schoolService);
        this.schoolService = schoolService;
    }

    @Override protected ResourceResponse createResource(SchoolRequest request) { return schoolService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, SchoolRequest request) { return schoolService.update(id, request); }
    @Override protected Specification<School> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.zoneId());
        return Specifications.all(Specifications.equal("zone.id", filter.zoneId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("name", "status"); }
}
