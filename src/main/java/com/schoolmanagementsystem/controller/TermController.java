package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.TermRequest;
import com.schoolmanagementsystem.entity.Term;
import com.schoolmanagementsystem.service.TermService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/terms")
public class TermController extends BaseCrudController<Term, TermRequest, ResourceResponse> {
    private final TermService termService;
    private record Filter(Long schoolId, Long termId, Long academicYearId) {}

    public TermController(TermService termService) {
        super(termService);
        this.termService = termService;
    }

    @Override protected ResourceResponse createResource(TermRequest request) { return termService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, TermRequest request) { return termService.update(id, request); }
    @Override protected Specification<Term> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(), parameters.termId(), parameters.academicYearId());
        return Specifications.all(
                Specifications.equal("academicYear.school.id", filter.schoolId()),
                Specifications.equal("academicYear.id", filter.academicYearId()),
                Specifications.equal("id", filter.termId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("name", "termNumber", "startDate", "endDate"); }
}
