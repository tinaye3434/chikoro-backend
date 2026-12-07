package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ClassCourseRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.service.ClassCourseService;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/class-courses")
public class ClassCourseController
        extends BaseCrudController<ClassCourse, ClassCourseRequest, ResourceResponse> {
    private final ClassCourseService classCourseService;
    private record Filter(Long schoolId, Long classCourseId) {}

    public ClassCourseController(ClassCourseService classCourseService) {
        super(classCourseService);
        this.classCourseService = classCourseService;
    }

    @Override protected ResourceResponse createResource(ClassCourseRequest request) { return classCourseService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ClassCourseRequest request) { return classCourseService.update(id, request); }
    @Override protected Specification<ClassCourse> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId(), parameters.classCourseId());
        return Specifications.all(
                Specifications.equal("classAcademicYear.schoolClass.school.id", filter.schoolId()),
                Specifications.equal("id", filter.classCourseId()));
    }
}
