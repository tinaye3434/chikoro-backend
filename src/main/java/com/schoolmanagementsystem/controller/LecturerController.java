package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.LecturerRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Lecturer;
import com.schoolmanagementsystem.service.LecturerService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/lecturers")
public class LecturerController
        extends BaseCrudController<Lecturer, LecturerRequest, ResourceResponse> {
    private final LecturerService lecturerService;
    private record Filter(Long schoolId) {}

    public LecturerController(LecturerService lecturerService) {
        super(lecturerService);
        this.lecturerService = lecturerService;
    }

    @Override protected ResourceResponse createResource(LecturerRequest request) { return lecturerService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, LecturerRequest request) { return lecturerService.update(id, request); }
    @Override protected Specification<Lecturer> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId());
        return Specifications.equal("school.id", filter.schoolId());
    }
    @Override protected Set<String> sortableFields() { return sortableFields("firstName", "lastName", "email"); }
}
