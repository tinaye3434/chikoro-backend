package com.schoolmanagementsystem.controller;

import com.schoolmanagementsystem.dto.ResourceResponse;
import com.schoolmanagementsystem.dto.StudentRequest;
import com.schoolmanagementsystem.entity.Student;
import com.schoolmanagementsystem.service.StudentService;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/students")
public class StudentController
        extends BaseCrudController<Student, StudentRequest, ResourceResponse> {
    private final StudentService studentService;
    private record Filter(Long schoolId, Long studentId) {}

    public StudentController(StudentService studentService) {
        super(studentService);
        this.studentService = studentService;
    }

    @Override protected ResourceResponse createResource(StudentRequest request) { return studentService.create(request); }
    @Override protected ResourceResponse updateResource(Long id, StudentRequest request) { return studentService.update(id, request); }
    @Override protected Specification<Student> specification(QueryParameters parameters) {
        Filter filter = new Filter(parameters.schoolId(), parameters.studentId());
        return Specifications.all(
                Specifications.equal("school.id", filter.schoolId()),
                Specifications.equal("id", filter.studentId()));
    }
    @Override protected Set<String> sortableFields() { return sortableFields("firstName", "surname", "email", "studentNumber"); }
}
