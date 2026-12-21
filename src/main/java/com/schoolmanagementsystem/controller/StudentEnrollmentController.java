package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentEnrollmentRequest;
import com.schoolmanagementsystem.entity.StudentEnrollment;
import com.schoolmanagementsystem.enums.EnrollmentStatus;
import com.schoolmanagementsystem.service.StudentEnrollmentService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/student-enrollments")
public class StudentEnrollmentController
        extends BaseCrudController<StudentEnrollment, StudentEnrollmentRequest, ResourceResponse> {
    private final StudentEnrollmentService enrollmentService;
    private record Filter(
            Long schoolId, Long studentId, Long classAcademicYearId, EnrollmentStatus status) {}

    public StudentEnrollmentController(StudentEnrollmentService enrollmentService) {
        super(enrollmentService);
        this.enrollmentService = enrollmentService;
    }

    @Override protected ResourceResponse createResource(StudentEnrollmentRequest request) { return enrollmentService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, StudentEnrollmentRequest request) { return enrollmentService.update(id, request); }
    @Override protected Specification<StudentEnrollment> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.studentId(),
                parameters.classAcademicYearId(),
                parseEnum(parameters.status(), EnrollmentStatus.class));
        return Specifications.all(
                Specifications.equal("student.school.id", filter.schoolId()),
                Specifications.equal("student.id", filter.studentId()),
                Specifications.equal("classAcademicYear.id", filter.classAcademicYearId()),
                Specifications.equal("status", filter.status()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("studyYear", "enrollmentDate", "status"); }
}
