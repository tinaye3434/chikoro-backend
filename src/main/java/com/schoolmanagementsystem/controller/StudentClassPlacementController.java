package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentClassPlacementRequest;
import com.schoolmanagementsystem.entity.StudentClassPlacement;
import com.schoolmanagementsystem.service.StudentClassPlacementService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student-class-placements")
public class StudentClassPlacementController extends BaseCrudController<
        StudentClassPlacement, StudentClassPlacementRequest, ResourceResponse> {
    private final StudentClassPlacementService placementService;

    public StudentClassPlacementController(StudentClassPlacementService placementService) {
        super(placementService);
        this.placementService = placementService;
    }

    @Override protected ResourceResponse createResource(StudentClassPlacementRequest request) {
        return placementService.create(request);
    }

    @Override protected ResourceResponse updateResource(Long id, StudentClassPlacementRequest request) {
        return placementService.update(id, request);
    }

    @Override protected Specification<StudentClassPlacement> specification(QueryParameters parameters) {
        return Specifications.all(
                Specifications.equal("studentEnrollment.student.school.id", parameters.schoolId()),
                Specifications.equal("studentEnrollment.student.id", parameters.studentId()),
                Specifications.equal("studentEnrollment.id", parameters.studentEnrollmentId()),
                Specifications.equal("term.id", parameters.termId()),
                Specifications.equal("studentEnrollment.academicYear.id", parameters.academicYearId()),
                Specifications.equal("schoolClass.id", parameters.schoolClassId()),
                Specifications.equal("classRepresentative", parameters.classRepresentative()));
    }

    @Override protected Set<String> sortableFields() {
        return sortableFields("term.startDate", "schoolClass.name");
    }
}
