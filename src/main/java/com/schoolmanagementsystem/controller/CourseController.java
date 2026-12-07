package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.CourseRequest;
import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.entity.Course;
import com.schoolmanagementsystem.service.CourseService;
import java.util.Set;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/courses")
public class CourseController extends BaseCrudController<Course, CourseRequest, ResourceResponse> {
    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        super(courseService);
        this.courseService = courseService;
    }

    @Override protected ResourceResponse createResource(CourseRequest request) { return courseService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, CourseRequest request) { return courseService.update(id, request); }
    @Override protected Set<String> sortableFields() { return sortableFields("code", "name"); }
}
