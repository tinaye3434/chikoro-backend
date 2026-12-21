package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ClassAcademicYearRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassAcademicYear;
import com.schoolmanagementsystem.service.ClassAcademicYearService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/class-academic-years")
public class ClassAcademicYearController
        extends BaseCrudController<ClassAcademicYear, ClassAcademicYearRequest, ResourceResponse> {
    private final ClassAcademicYearService classAcademicYearService;
    private record Filter(Long schoolId, Long schoolClassId, Long academicYearId) {}

    public ClassAcademicYearController(ClassAcademicYearService classAcademicYearService) {
        super(classAcademicYearService);
        this.classAcademicYearService = classAcademicYearService;
    }

    @Override protected ResourceResponse createResource(ClassAcademicYearRequest request) { return classAcademicYearService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ClassAcademicYearRequest request) { return classAcademicYearService.update(id, request); }
    @Override protected Specification<ClassAcademicYear> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(), parameters.schoolClassId(), parameters.academicYearId());
        return Specifications.all(
                Specifications.equal("schoolClass.school.id", filter.schoolId()),
                Specifications.equal("schoolClass.id", filter.schoolClassId()),
                Specifications.equal("academicYear.id", filter.academicYearId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("academicYear.startDate"); }
}
