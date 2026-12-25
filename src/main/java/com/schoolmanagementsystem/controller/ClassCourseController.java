package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ClassCourseRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.ClassCourse;
import com.schoolmanagementsystem.service.ClassCourseService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/class-courses")
public class ClassCourseController
        extends BaseCrudController<ClassCourse, ClassCourseRequest, ResourceResponse> {
    private final ClassCourseService classCourseService;
    private record Filter(
            Long schoolId,
            Long classCourseId,
            Long schoolClassId,
            Long termId,
            Long courseId,
            Long lecturerId) {}

    public ClassCourseController(ClassCourseService classCourseService) {
        super(classCourseService);
        this.classCourseService = classCourseService;
    }

    @Override protected ResourceResponse createResource(ClassCourseRequest request) { return classCourseService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, ClassCourseRequest request) { return classCourseService.update(id, request); }
    @Override protected Specification<ClassCourse> specification(QueryParameters parameters) {
        Filter filter = new Filter(
                parameters.schoolId(),
                parameters.classCourseId(),
                parameters.schoolClassId(),
                parameters.termId(),
                parameters.courseId(),
                parameters.lecturerId());
        return Specifications.all(
                Specifications.equal("schoolClass.school.id", filter.schoolId()),
                Specifications.equal("schoolClass.id", filter.schoolClassId()),
                Specifications.equal("term.id", filter.termId()),
                Specifications.equal("course.id", filter.courseId()),
                Specifications.equal("lecturer.id", filter.lecturerId()),
                Specifications.equal("id", filter.classCourseId()));
    }
    @Override protected Set<String> sortableFields() {
        return sortableFields("term.startDate", "course.name", "lecturer.lastName", "schoolClass.name");
    }
}
